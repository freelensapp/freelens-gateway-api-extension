// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TCPRouteDetails } from "./tcp-route-details-v1";
import { TCPRouteDetails as TCPRouteDetails_v1alpha2 } from "./tcp-route-details-v1alpha2";
import { TLSRouteDetails } from "./tls-route-details-v1";
import { TLSRouteDetails as TLSRouteDetails_v1alpha2 } from "./tls-route-details-v1alpha2";
import { TLSRouteDetails as TLSRouteDetails_v1alpha3 } from "./tls-route-details-v1alpha3";
import { UDPRouteDetails } from "./udp-route-details-v1";
import { UDPRouteDetails as UDPRouteDetails_v1alpha2 } from "./udp-route-details-v1alpha2";

import type { ComponentType } from "react";

import type { TCPRouteRule } from "../../api/k8s/tcp-route-v1";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const panels = {
  TCPRoute: TCPRouteDetails,
  "TCPRoute v1alpha2": TCPRouteDetails_v1alpha2,
  TLSRoute: TLSRouteDetails,
  "TLSRoute v1alpha3": TLSRouteDetails_v1alpha3,
  "TLSRoute v1alpha2": TLSRouteDetails_v1alpha2,
  UDPRoute: UDPRouteDetails,
  "UDPRoute v1alpha2": UDPRouteDetails_v1alpha2,
};

// The rules of these routes have the same fields, and their panels show them alike.
describe.each(Object.entries(panels))("the rules in the panel of %s", (_name, Details) => {
  function renderRules(rules: TCPRouteRule[]) {
    const Panel = Details as unknown as ComponentType<{ object: unknown }>;

    render(<Panel object={{ getId: () => "route", getNs: () => "default", spec: { rules } }} />);
  }

  it("shows the backends of a rule", () => {
    renderRules([{ name: "web", backendRefs: [{ name: "one", port: 443, weight: 2 }, { name: "two" }] }]);

    const backends = screen.getByText("Backend References", { selector: "dt" }).nextElementSibling as HTMLElement;

    expect(screen.getByText("(web)")).toBeDefined();
    expect(
      [...backends.querySelectorAll('[role="row"]')].map((row) => [...row.children].map((cell) => cell.textContent)),
    ).toEqual([
      ["Reference", "Port", "Weight"],
      ["one", "443", "2"],
      ["two", "-", "-"],
    ]);
  });

  // `backendRefs` is optional in v1alpha2 of Gateway API v1.1 to v1.3.
  it("shows rules without backends, also when they are equal", () => {
    const consoleError = vi.spyOn(console, "error");

    renderRules([{}, {}]);

    expect(screen.getByText("Rule 1")).toBeDefined();
    expect(screen.getByText("Rule 2")).toBeDefined();
    expect(screen.queryByText("Backend References")).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });
});
