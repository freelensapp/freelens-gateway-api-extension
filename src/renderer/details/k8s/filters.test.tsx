// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Filters } from "./filters";

import type { Renderer } from "@freelensapp/extensions";

import type { HTTPRouteFilter } from "../../api/k8s/http-route-v1";

afterEach(() => {
  cleanup();
});

function route(id = "route") {
  return { getId: () => id, getNs: () => "default" } as unknown as Renderer.K8sApi.KubeObject;
}

/** The items below the title of a filter, by their names. */
function getItems(title: string) {
  const terms = screen.getByText(title).parentElement?.parentElement?.querySelectorAll("dt") ?? [];

  return Object.fromEntries([...terms].map((term) => [term.textContent, term.nextElementSibling?.textContent]));
}

/** The items of one filter. */
function renderItems(filter: HTTPRouteFilter) {
  render(<Filters object={route()} filters={[filter]} />);

  return getItems(`Filter 1: ${filter.type}`);
}

const authorization = (value: string): HTTPRouteFilter[] => [
  { type: "RequestHeaderModifier", requestHeaderModifier: { set: [{ name: "Authorization", value }] } },
];

describe("Filters", () => {
  it.each([
    ["RequestHeaderModifier", "requestHeaderModifier"],
    ["ResponseHeaderModifier", "responseHeaderModifier"],
  ] as const)("shows the names of the headers of a %s, without their values", (type, field) => {
    const items = renderItems({
      type,
      [field]: {
        set: [{ name: "X-Set", value: "set-value" }],
        add: [
          { name: "X-Add", value: "add-value" },
          { name: "X-Other", value: "other-value" },
        ],
        remove: ["X-Remove", "X-Remove-Too"],
      },
    });

    expect(items).toEqual({
      "Set Headers": "X-SetShow",
      "Add Headers": "X-AddShowX-OtherShow",
      "Remove Headers": "X-Remove, X-Remove-Too",
    });
  });

  it("has the value of a header in the page only on request", () => {
    const { container } = render(<Filters object={route()} filters={authorization("first-value")} />);

    expect(screen.getByText("Authorization")).toBeDefined();
    expect(container.innerHTML).not.toContain("first-value");

    fireEvent.click(screen.getByText("Show"));
    expect(container.innerHTML).toContain("first-value");

    fireEvent.click(screen.getByText("Hide"));
    expect(container.innerHTML).not.toContain("first-value");
  });

  it("hides the values again for another object", () => {
    const { container, rerender } = render(<Filters object={route()} filters={authorization("first-value")} />);

    fireEvent.click(screen.getByText("Show"));
    rerender(<Filters object={route("other")} filters={authorization("second-value")} />);

    expect(screen.getByText("Authorization")).toBeDefined();
    expect(container.innerHTML).not.toContain("second-value");
  });

  it("shows a mirror with its backend and the part of the requests", () => {
    expect(
      renderItems({
        type: "RequestMirror",
        requestMirror: { backendRef: { name: "mirror", port: 80 }, fraction: { numerator: 1, denominator: 8 } },
      }),
    ).toEqual({ Backend: "mirror", Group: "-", Kind: "Service", Port: "80", "Mirrored Requests": "12.5% (1/8)" });
  });

  it("shows no part of the requests when the mirror sets none", () => {
    expect(
      renderItems({ type: "RequestMirror", requestMirror: { backendRef: { name: "mirror" } } }),
    ).not.toHaveProperty("Mirrored Requests");
  });

  it("shows every field of a redirect", () => {
    expect(
      renderItems({
        type: "RequestRedirect",
        requestRedirect: {
          scheme: "https",
          hostname: "example.com",
          path: { type: "ReplaceFullPath", replaceFullPath: "/moved" },
          port: 8443,
          statusCode: 301,
        },
      }),
    ).toEqual({
      Scheme: "https",
      Hostname: "example.com",
      Path: "ReplaceFullPath: /moved",
      Port: "8443",
      "Status Code": "301",
    });
  });

  it("shows only the status code, which has a default, of a redirect that sets nothing", () => {
    expect(renderItems({ type: "RequestRedirect", requestRedirect: {} })).toEqual({ "Status Code": "302" });
  });

  it("shows a rewrite, with what it sets only", () => {
    expect(
      renderItems({
        type: "URLRewrite",
        urlRewrite: { hostname: "internal.example.com", path: { type: "ReplacePrefixMatch", replacePrefixMatch: "" } },
      }),
    ).toEqual({ Hostname: "internal.example.com", Path: "ReplacePrefixMatch: (empty)" });
    cleanup();
    expect(renderItems({ type: "URLRewrite", urlRewrite: {} })).toEqual({});
  });

  it("shows CORS, with what it sets only", () => {
    expect(
      renderItems({
        type: "CORS",
        cors: {
          allowOrigins: ["https://example.com", "https://*.example.org"],
          allowMethods: ["GET", "PUT"],
          allowHeaders: ["X-Request"],
          exposeHeaders: ["X-Response"],
          allowCredentials: false,
          maxAge: 600,
        },
      }),
    ).toEqual({
      "Allow Origins": "https://example.com, https://*.example.org",
      "Allow Methods": "GET, PUT",
      "Allow Headers": "X-Request",
      "Expose Headers": "X-Response",
      "Allow Credentials": "false",
      "Max Age": "600 seconds",
    });
    cleanup();
    expect(renderItems({ type: "CORS", cors: {} })).toEqual({ "Max Age": "5 seconds" });
  });

  it("shows an external authorization and an extension below their own titles, in the order of the list", () => {
    render(
      <Filters
        object={route()}
        filters={[
          { type: "ExtensionRef", extensionRef: { group: "example.com", kind: "RateLimit", name: "limit" } },
          { type: "ExternalAuth", externalAuth: { protocol: "GRPC", backendRef: { name: "auth" }, grpc: {} } },
          { type: "ExtensionRef", extensionRef: { group: "", kind: "ConfigMap", name: "limit" } },
        ]}
      />,
    );

    expect(getItems("Filter 1: ExtensionRef")).toEqual({ Group: "example.com", Kind: "RateLimit", Name: "limit" });
    expect(getItems("Filter 2: ExternalAuth")).toMatchObject({ Protocol: "GRPC", Backend: "auth" });
    expect(getItems("Filter 3: ExtensionRef")).toEqual({ Group: "-", Kind: "ConfigMap", Name: "limit" });
  });
});
