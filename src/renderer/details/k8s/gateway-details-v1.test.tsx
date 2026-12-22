// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GatewayDetails } from "./gateway-details-v1";

import type { Gateway, GatewaySpec, GatewayStatus } from "../../api/k8s/gateway-v1";

afterEach(() => {
  cleanup();
});

function renderGateway({ spec, status }: { spec?: Partial<GatewaySpec>; status?: GatewayStatus }) {
  const object = { spec: { gatewayClassName: "example", listeners: [], ...spec }, status } as unknown as Gateway;

  render(<GatewayDetails object={object} />);
}

/** The content of the item with the name, one entry per line of it. */
function itemLines(name: string) {
  const content = screen.getByText(name, { selector: "dt" }).nextElementSibling;

  return [...(content?.children ?? [])].map((line) => line.textContent);
}

describe("GatewayDetails", () => {
  it("shows every address of the status", () => {
    renderGateway({
      status: { addresses: [{ type: "Hostname", value: "gateway.example.com" }, { value: "192.0.2.1" }] },
    });

    expect(itemLines("Addresses")).toEqual(["Hostname: gateway.example.com", "IPAddress: 192.0.2.1"]);
    expect(screen.queryByText("Spec Addresses")).toBeNull();
  });

  it("keeps the requested addresses of the spec apart from those of the status", () => {
    renderGateway({
      spec: { addresses: [{ value: "192.0.2.10" }] },
      status: { addresses: [{ value: "192.0.2.1" }] },
    });

    expect(itemLines("Addresses")).toEqual(["IPAddress: 192.0.2.1"]);
    expect(screen.getByText("Spec Addresses")).toBeDefined();
    expect(screen.getByText("Address 1").nextElementSibling?.textContent).toBe("IPAddress: 192.0.2.10");
  });

  it("shows the routability of an address only when it is set", () => {
    renderGateway({
      spec: { addresses: [{ type: "Hostname", routability: "example.com/private" }] },
      status: {
        addresses: [
          { value: "192.0.2.1", routability: "Cluster" },
          { value: "192.0.2.2", routability: "" },
          { value: "192.0.2.3" },
        ],
      },
    });

    expect(itemLines("Addresses")).toEqual([
      "IPAddress: 192.0.2.1 (Routability: Cluster)",
      "IPAddress: 192.0.2.2",
      "IPAddress: 192.0.2.3",
    ]);
    expect(screen.getByText("Address 1").nextElementSibling?.textContent).toBe(
      "Hostname: - (Routability: example.com/private)",
    );
  });

  it.each(["True", "False", "Unknown"])("shows the condition AddressesAssigned with the status %s", (status) => {
    renderGateway({ status: { conditions: [{ type: "AddressesAssigned", status }] } });

    expect(screen.getByText("Addresses Assigned").nextElementSibling?.textContent).toBe(status);
  });

  it("leaves out the condition AddressesAssigned when the controller does not report it", () => {
    renderGateway({ status: { conditions: [{ type: "Accepted", status: "True" }] } });

    expect(screen.queryByText("Addresses Assigned")).toBeNull();
    expect(screen.getByText("Programmed").nextElementSibling?.textContent).toBe("Unknown");
  });

  it.each([undefined, {}, { listeners: [], attachedListenerSets: 0 }])(
    "has no section for the status %j, which has nothing to show there",
    (status) => {
      renderGateway({ status });

      expect(screen.queryByText("Status")).toBeNull();
    },
  );

  it.each([
    [{ attachedListenerSets: 2 }, "Attached Listener Sets", "2"],
    [
      { listeners: [{ name: "http", attachedRoutes: 0, supportedKinds: [], conditions: [] }] },
      "Listener http Attached Routes",
      "0",
    ],
  ])("has a section for the status %j", (status, name, content) => {
    renderGateway({ status });

    expect(screen.getByText("Status")).toBeDefined();
    expect(screen.getByText(name).nextElementSibling?.textContent).toBe(content);
  });

  it("shows a dash for a Gateway that has no address yet, also when it requests one", () => {
    renderGateway({ spec: { addresses: [{ value: "192.0.2.10" }] } });

    expect(itemLines("Addresses")).toEqual(["-"]);
  });
});
