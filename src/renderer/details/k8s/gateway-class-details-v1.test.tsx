// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GatewayClassDetails } from "./gateway-class-details-v1";

import type { GatewayClass, GatewayClassSpec } from "../../api/k8s/gateway-class-v1";

afterEach(() => {
  cleanup();
});

function renderGatewayClass(spec: GatewayClassSpec) {
  render(<GatewayClassDetails object={{ spec } as unknown as GatewayClass} />);
}

describe("GatewayClassDetails", () => {
  it("shows the description", () => {
    renderGatewayClass({ controllerName: "example.com/controller", description: "The public gateways" });

    expect(screen.getByText("Description").nextElementSibling?.textContent).toBe("The public gateways");
  });

  it("leaves out the description when there is none", () => {
    renderGatewayClass({ controllerName: "example.com/controller" });

    expect(screen.getByText("Controller Name")).toBeDefined();
    expect(screen.queryByText("Description")).toBeNull();
  });
});
