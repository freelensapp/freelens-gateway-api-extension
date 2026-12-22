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

  it("shows a dash for a Gateway that has no address yet, also when it requests one", () => {
    renderGateway({ spec: { addresses: [{ value: "192.0.2.10" }] } });

    expect(itemLines("Addresses")).toEqual(["-"]);
  });
});
