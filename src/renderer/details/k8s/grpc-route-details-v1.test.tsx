// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GRPCRouteDetails } from "./grpc-route-details-v1";

import type { GRPCRoute } from "../../api/k8s";
import type { GRPCRouteSpec } from "../../api/k8s/grpc-route-v1";

afterEach(() => {
  cleanup();
});

function renderRoute(spec?: GRPCRouteSpec) {
  render(<GRPCRouteDetails object={{ getId: () => "route", getNs: () => "default", spec } as unknown as GRPCRoute} />);
}

const getItem = (name: string) => screen.getByText(name, { selector: "dt" }).nextElementSibling;

describe("GRPCRouteDetails", () => {
  it("shows the rules and the parents of the spec", () => {
    renderRoute({ parentRefs: [{ name: "gateway" }], rules: [{ name: "first" }] });

    expect(screen.getByText("gateway")).toBeDefined();
    expect(screen.getByText("Rules")).toBeDefined();
    expect(screen.getByText("(first)")).toBeDefined();
  });

  // `spec` is optional in Gateway API v1.1 to v1.3.
  it("shows a route without a spec", () => {
    renderRoute();

    expect(getItem("Accepted")?.textContent).toBe("Unknown");
    expect(getItem("Parent References")?.textContent).toBe("-");
    expect(screen.queryByText("Rules")).toBeNull();
  });
});
