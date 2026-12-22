// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GRPCRouteDetails } from "./grpc-route-details-v1";
import { HTTPRouteDetails } from "./http-route-details-v1";

import type { GRPCRoute, HTTPRoute } from "../../api/k8s";
import type { GRPCRouteRule } from "../../api/k8s/grpc-route-v1";
import type { HTTPRouteRule } from "../../api/k8s/http-route-v1";

afterEach(() => {
  cleanup();
});

const metadata = { getId: () => "route", getNs: () => "default" };

function renderHTTPRoute(rules: HTTPRouteRule[]) {
  render(<HTTPRouteDetails object={{ ...metadata, spec: { rules } } as unknown as HTTPRoute} />);
}

function renderGRPCRoute(rules: GRPCRouteRule[]) {
  render(<GRPCRouteDetails object={{ ...metadata, spec: { rules } } as unknown as GRPCRoute} />);
}

/** The content of an item of a rule. */
function getContent(name: string) {
  return screen.getByText(name, { selector: "dt" }).nextElementSibling as HTMLElement;
}

/** The items inside an item of a rule, by their names. */
function getItems(name: string) {
  return Object.fromEntries(
    within(getContent(name))
      .getAllByRole("term")
      .map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );
}

// The panels show what both kinds have with the same components.
describe.each<[string, (rules: Omit<GRPCRouteRule, "matches">[]) => void]>([
  ["HTTPRouteDetails", renderHTTPRoute],
  ["GRPCRouteDetails", renderGRPCRoute],
])("a rule in %s", (_name, renderRoute) => {
  it("shows the filters of the rule last, apart from those of its backends", () => {
    renderRoute([
      {
        filters: [{ type: "RequestHeaderModifier", requestHeaderModifier: { remove: ["X-Rule"] } }],
        backendRefs: [
          {
            name: "web",
            filters: [{ type: "RequestHeaderModifier", requestHeaderModifier: { remove: ["X-Backend"] } }],
          },
        ],
        sessionPersistence: {},
      },
    ]);

    const backends = getContent("Backend References");
    const filters = getContent("Filters");

    expect(within(filters).getAllByText(/^Filter 1/)).toHaveLength(1);
    expect(getItems("Filters")).toEqual({ "Remove Headers": "X-Rule" });
    expect(getItems("Backend References")).toMatchObject({ Backend: "web", "Remove Headers": "X-Backend" });
    expect(backends.compareDocumentPosition(filters)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(filters.parentElement?.nextElementSibling).toBeNull();
  });

  it.each([
    [{ type: "Header", header: { name: "X-Session" } } as const],
    [{ type: "Header", sessionName: "X-Session" } as const],
  ])("shows the session persistence %j, of v1.7 and v1.6", (sessionPersistence) => {
    renderRoute([{ sessionPersistence }]);

    expect(getItems("Session Persistence")).toEqual({ Type: "Header", "Header Name": "X-Session" });
  });

  it("leaves out what the rule does not have, and shows two rules that are the same", () => {
    renderRoute([{}, {}]);

    for (const title of ["Rule 1", "Rule 2"]) {
      const rule = screen.getByText(title).parentElement?.parentElement as HTMLElement;

      expect(within(rule).queryAllByRole("term")).toEqual([]);
    }
  });
});

describe("the timeouts of a rule in HTTPRouteDetails", () => {
  it("shows what the fields hold, also a timeout that is turned off", () => {
    renderHTTPRoute([{ timeouts: { request: "0s", backendRequest: "1m30s" } }]);

    expect(getItems("Timeouts")).toEqual({ Request: "0s", "Backend Request": "1m30s" });
  });

  it("does not show a timeout that is not set as a value", () => {
    renderHTTPRoute([{ timeouts: { request: "10s" } }]);

    expect(getItems("Timeouts")).toEqual({ Request: "10s", "Backend Request": "-" });
  });
});
