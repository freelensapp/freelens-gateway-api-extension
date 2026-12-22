// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RouteBackends } from "./route-backends";

import type { Renderer } from "@freelensapp/extensions";

import type { HTTPBackendRef } from "../../api/k8s/http-route-v1";

afterEach(() => {
  cleanup();
});

function renderBackends(backendRefs: HTTPBackendRef[]) {
  const object = { getId: () => "route", getNs: () => "default" } as unknown as Renderer.K8sApi.KubeObject;

  render(<RouteBackends object={object} backendRefs={backendRefs} />);
}

/** The element with everything of a backend, by the title of it. */
function getBackend(title: string) {
  return screen.getByText(title).parentElement?.parentElement as HTMLElement;
}

function getItems(element: HTMLElement) {
  return within(element)
    .getAllByRole("term")
    .map((term) => [term.textContent, term.nextElementSibling?.textContent]);
}

describe("RouteBackends", () => {
  it("shows the reference with its group and the weight, with the defaults of the API", () => {
    renderBackends([
      { name: "web", port: 80 },
      { group: "gateway.networking.x-k8s.io", kind: "XBackend", name: "external", namespace: "other", weight: 0 },
    ]);

    expect(getItems(getBackend("Backend 1: web"))).toEqual([
      ["Backend", "web"],
      ["Group", "-"],
      ["Kind", "Service"],
      ["Port", "80"],
      ["Weight", "1"],
    ]);
    expect(getItems(getBackend("Backend 2: external"))).toEqual([
      ["Backend", "external"],
      ["Group", "gateway.networking.x-k8s.io"],
      ["Kind", "XBackend"],
      ["Namespace", "other"],
      ["Weight", "0"],
    ]);
  });

  it("shows the filters of a backend within that backend, below its own items", () => {
    renderBackends([
      { name: "web", filters: [{ type: "ResponseHeaderModifier", responseHeaderModifier: { remove: ["X-One"] } }] },
      { name: "plain", filters: [] },
      {
        name: "web",
        filters: [
          { type: "ResponseHeaderModifier", responseHeaderModifier: { remove: ["X-Two"] } },
          { type: "URLRewrite", urlRewrite: { hostname: "internal.example.com" } },
        ],
      },
    ]);

    const first = getBackend("Backend 1: web");
    const plain = getBackend("Backend 2: plain");
    const last = getBackend("Backend 3: web");

    expect(within(first).getByText("Filter 1: ResponseHeaderModifier")).toBeDefined();
    expect(getItems(first).slice(-2)).toEqual([
      ["Weight", "1"],
      ["Remove Headers", "X-One"],
    ]);
    expect(within(plain).queryByText(/^Filter/)).toBeNull();
    expect(
      within(last)
        .getAllByText(/^Filter/)
        .map((title) => title.textContent),
    ).toEqual(["Filter 1: ResponseHeaderModifier", "Filter 2: URLRewrite"]);
    expect(getItems(last).slice(-2)).toEqual([
      ["Remove Headers", "X-Two"],
      ["Hostname", "internal.example.com"],
    ]);
  });
});
