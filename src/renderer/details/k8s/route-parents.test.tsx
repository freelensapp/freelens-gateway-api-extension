// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GRPCRouteDetails } from "./grpc-route-details-v1";
import { HTTPRouteDetails } from "./http-route-details-v1";
import { TCPRouteDetails } from "./tcp-route-details-v1";
import { TCPRouteDetails as TCPRouteDetails_v1alpha2 } from "./tcp-route-details-v1alpha2";
import { TLSRouteDetails } from "./tls-route-details-v1";
import { TLSRouteDetails as TLSRouteDetails_v1alpha2 } from "./tls-route-details-v1alpha2";
import { TLSRouteDetails as TLSRouteDetails_v1alpha3 } from "./tls-route-details-v1alpha3";
import { UDPRouteDetails } from "./udp-route-details-v1";
import { UDPRouteDetails as UDPRouteDetails_v1alpha2 } from "./udp-route-details-v1alpha2";

import type { ComponentType } from "react";

import type { CommonRouteSpec, RouteParentStatus } from "../../api/k8s/types";

afterEach(() => {
  cleanup();
});

const panels = {
  HTTPRoute: HTTPRouteDetails,
  GRPCRoute: GRPCRouteDetails,
  TCPRoute: TCPRouteDetails,
  "TCPRoute v1alpha2": TCPRouteDetails_v1alpha2,
  TLSRoute: TLSRouteDetails,
  "TLSRoute v1alpha3": TLSRouteDetails_v1alpha3,
  "TLSRoute v1alpha2": TLSRouteDetails_v1alpha2,
  UDPRoute: UDPRouteDetails,
  "UDPRoute v1alpha2": UDPRouteDetails_v1alpha2,
};

const conditions = [{ type: "Accepted", status: "True" }];

/** The items below each title of the parent statuses, in their order. */
function getStatuses() {
  return screen
    .getAllByText("Controller Name")
    .map((term) => term.parentElement?.parentElement as HTMLElement)
    .map((status) =>
      Object.fromEntries(
        [...status.querySelectorAll("dt")].map((term) => [term.textContent, term.nextElementSibling?.textContent]),
      ),
    );
}

// Every route has these fields in the same types, and shows them with the same components.
describe.each(Object.entries(panels))("the parents in the panel of %s", (_name, Details) => {
  function renderRoute(spec: CommonRouteSpec, parents?: RouteParentStatus[]) {
    const Panel = Details as unknown as ComponentType<{ object: unknown }>;

    render(
      <Panel
        object={{
          getId: () => "route",
          getNs: () => "default",
          spec: { rules: [], ...spec },
          status: parents && { parents },
        }}
      />,
    );
  }

  it("shows every field of the references", () => {
    renderRoute({
      parentRefs: [
        { name: "gateway", sectionName: "http", port: 80 },
        { group: "", kind: "Service", namespace: "other", name: "mesh" },
      ],
    });

    expect(screen.getAllByRole("row").map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ["Group", "Kind", "Namespace", "Section Name", "Port", "Name"],
      ["gateway.networking.k8s.io", "Gateway", "default", "http", "80", "gateway"],
      ["-", "Service", "other", "-", "-", "mesh"],
    ]);
  });

  it("shows the status of every parent, also of the same one with another controller or section", () => {
    renderRoute({}, [
      { parentRef: { name: "gateway", sectionName: "http" }, controllerName: "example.com/one", conditions },
      { parentRef: { name: "gateway", sectionName: "http" }, controllerName: "example.com/two", conditions },
      {
        parentRef: { group: "", kind: "Service", namespace: "other", name: "mesh", port: 8080 },
        controllerName: "example.com/two",
        conditions: [
          { type: "Accepted", status: "True", reason: "Accepted" },
          { type: "ResolvedRefs", status: "False", reason: "BackendNotFound" },
        ],
      },
    ]);

    const gateway = {
      Parent: "gateway",
      Group: "gateway.networking.k8s.io",
      "Section Name": "http",
      Conditions: "Accepted: True",
    };

    expect(getStatuses()).toEqual([
      { ...gateway, "Controller Name": "example.com/one" },
      { ...gateway, "Controller Name": "example.com/two" },
      {
        "Controller Name": "example.com/two",
        Parent: "mesh",
        Group: "-",
        Namespace: "other",
        Port: "8080",
        Conditions: "Accepted: True (Accepted), ResolvedRefs: False (BackendNotFound)",
      },
    ]);
    expect(screen.getByText("Accepted", { selector: "dt" }).nextElementSibling?.textContent).toBe("True");
  });

  // `conditions` is optional in Gateway API v1.1 to v1.3.
  it("shows the status of a parent without conditions", () => {
    renderRoute({}, [{ parentRef: { name: "gateway" }, controllerName: "example.com/one" }]);

    expect(getStatuses()).toMatchObject([{ "Controller Name": "example.com/one", Conditions: "-" }]);
    expect(screen.getByText("Accepted", { selector: "dt" }).nextElementSibling?.textContent).toBe("Unknown");
  });

  it.each(["All", "None"] as const)("shows the scope %s of the default Gateways", (useDefaultGateways) => {
    renderRoute({ useDefaultGateways });

    expect(screen.getByText("Use Default Gateways").nextElementSibling?.textContent).toBe(useDefaultGateways);
  });

  it("leaves out the scope of the default Gateways when it is not set", () => {
    renderRoute({ parentRefs: [{ name: "gateway" }] });

    expect(screen.queryByText("Use Default Gateways")).toBeNull();
  });

  it("shows a dash without parents and without a status", () => {
    renderRoute({});

    expect(screen.getByText("Parent References", { selector: "dt" }).nextElementSibling?.textContent).toBe("-");
    expect(screen.getByText("Parents", { selector: "dt" }).nextElementSibling?.textContent).toBe("-");
  });
});
