// @vitest-environment jsdom

import { act, cleanup, render } from "@testing-library/react";
import { observable, runInAction } from "mobx";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Gateway } from "../../api/k8s/gateway-v1";
import { HTTPRouteHostnames } from "./http-route-hostnames";

import type { Common, Renderer } from "@freelensapp/extensions";

import type { HTTPRoute } from "../../api/k8s";

vi.mock("../../components/load-lists", () => ({
  getClusterContext: () => ({ contextNamespaces: ["apps"], hasSelectedAll: false }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const column = { name: "Hostnames", type: "string", jsonPath: ".spec.hostnames" } as const;

function createRoute(hostnames: string[] | undefined, resourceVersion = "1") {
  return {
    metadata: { resourceVersion },
    getNs: () => "apps",
    spec: { hostnames, parentRefs: [{ name: "public" }] },
  } as unknown as HTTPRoute;
}

const route = createRoute(["a.example.com", "b.example.com"]);

const gateway = {
  getName: () => "public",
  getNs: () => "apps",
  spec: { listeners: [{ name: "https", port: 443, protocol: "HTTPS" }] },
};

// The host's store of the Gateways. A load answers when the test lets it.
function serveGateways() {
  const items = observable.array<typeof gateway>([], { deep: false });
  const loads: Renderer.K8sApi.KubeObjectStoreLoadAllParams[] = [];
  const watches: AbortSignal[] = [];
  const pending: (() => void)[] = [];
  const store = {
    api: { isNamespaced: true },
    items,
    loadAll: (params: Renderer.K8sApi.KubeObjectStoreLoadAllParams) => {
      loads.push(params);
      return new Promise<void>((resolve) => pending.push(resolve));
    },
    subscribe: ({ abortController }: Renderer.K8sApi.KubeObjectStoreSubscribeParams) => {
      if (abortController) watches.push(abortController.signal);
      return () => abortController?.abort();
    },
  };

  vi.spyOn(Gateway, "getStore").mockReturnValue(store as never);

  return {
    loads,
    activeLoads: () => loads.filter(({ reqInit }) => !reqInit?.signal?.aborted).length,
    activeWatches: () => watches.filter((signal) => !signal.aborted).length,
    answer: (loaded: (typeof gateway)[]) =>
      act(async () => {
        runInAction(() => items.replace(loaded));
        for (const resolve of pending.splice(0)) resolve();
      }),
  };
}

function hostnames(object: HTTPRoute) {
  const props: Common.Types.CustomResourceColumnProps<HTTPRoute> = { object, value: undefined, column };

  return <HTTPRouteHostnames {...props} />;
}

/** The entries, one per line, each with the URL it links to. */
function entries(container: HTMLElement) {
  return [...(container.firstElementChild?.children ?? [])].map((line) => [
    line.textContent,
    line.querySelector("a")?.getAttribute("href"),
  ]);
}

const asText = [
  ["a.example.com/", undefined],
  ["b.example.com/", undefined],
];
const asLinks = [
  ["https://a.example.com/", "https://a.example.com/"],
  ["https://b.example.com/", "https://b.example.com/"],
];

describe("HTTPRouteHostnames", () => {
  it("shows text on a cluster without the Gateway CRD", () => {
    expect(entries(render(hostnames(route)).container)).toEqual(asText);
  });

  it("shows text until the Gateways are loaded, and links then", async () => {
    const gateways = serveGateways();
    const { container } = render(hostnames(route));

    expect(entries(container)).toEqual(asText);

    await gateways.answer([gateway]);

    expect(entries(container)).toEqual(asLinks);
    expect(gateways.activeWatches()).toBe(1);
  });

  it("shows text when no Gateway could be read, and loads past a namespace that fails", async () => {
    const gateways = serveGateways();
    const { container } = render(hostnames(route));
    await gateways.answer([]);

    expect(entries(container)).toEqual(asText);
    expect(gateways.loads).toEqual([
      expect.objectContaining({ namespaces: ["apps"], onLoadFailure: expect.any(Function) }),
    ]);
  });

  it("shows * for a route without hostnames, as the list does", () => {
    expect(entries(render(hostnames(createRoute(undefined))).container)).toEqual([["*", undefined]]);
  });

  it("keeps its load for a new version of the route", async () => {
    const gateways = serveGateways();
    const { container, rerender } = render(hostnames(route));
    await gateways.answer([gateway]);

    rerender(hostnames(createRoute(["c.example.com"], "2")));

    expect(entries(container)).toEqual([["https://c.example.com/", "https://c.example.com/"]]);
    expect(gateways.loads).toHaveLength(1);
  });

  it("aborts the load when the details close before it ends", async () => {
    const gateways = serveGateways();
    const { unmount } = render(hostnames(route));

    unmount();

    expect(gateways.activeLoads()).toBe(0);

    await gateways.answer([gateway]);

    expect(gateways.activeWatches()).toBe(0);
  });

  it("ends the watch when the details close, and loads again for another object", async () => {
    const gateways = serveGateways();
    // The host keys the details by the id of the object.
    const { rerender, unmount } = render(<div key="one">{hostnames(route)}</div>);
    await gateways.answer([gateway]);

    rerender(<div key="two">{hostnames(createRoute(["c.example.com"]))}</div>);

    expect(gateways.activeWatches()).toBe(0);
    expect(gateways.loads).toHaveLength(2);

    await gateways.answer([gateway]);

    expect(gateways.activeWatches()).toBe(1);

    unmount();

    expect(gateways.activeWatches()).toBe(0);
  });

  it("loads the Gateways once for every row of the host's list", async () => {
    const gateways = serveGateways();
    const { unmount } = render(
      <>
        {hostnames(route)}
        {hostnames(createRoute(["c.example.com"]))}
      </>,
    );
    await gateways.answer([gateway]);

    expect(gateways.loads).toHaveLength(1);
    expect(gateways.activeWatches()).toBe(1);

    unmount();

    expect(gateways.activeWatches()).toBe(0);
  });

  it("loads the Gateways under React.StrictMode, which mounts it twice", async () => {
    const gateways = serveGateways();
    const { container } = render(<StrictMode>{hostnames(route)}</StrictMode>);

    expect(gateways.activeLoads()).toBe(1);

    await gateways.answer([gateway]);

    expect(entries(container)).toEqual(asLinks);
    expect(gateways.activeWatches()).toBe(1);
  });
});
