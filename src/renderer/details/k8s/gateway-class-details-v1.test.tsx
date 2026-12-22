// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GatewayClassDetails } from "./gateway-class-details-v1";

import type { GatewayClass, GatewayClassSpec, GatewayClassStatus } from "../../api/k8s/gateway-class-v1";

afterEach(() => {
  cleanup();
});

function renderGatewayClass(spec: GatewayClassSpec, status?: GatewayClassStatus) {
  render(<GatewayClassDetails object={{ spec, status } as unknown as GatewayClass} />);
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

  it.each<[string, GatewayClassStatus["supportedFeatures"]]>([
    ["the objects since v1.2", [{ name: "Gateway" }, { name: "HTTPRoute" }]],
    ["the strings of v1.1", ["Gateway", "HTTPRoute"]],
  ])("shows the supported features from %s", (_shape, supportedFeatures) => {
    renderGatewayClass({ controllerName: "example.com/controller" }, { supportedFeatures });

    expect(screen.getByText("Supported Features")).toBeDefined();
    expect(screen.getByText("Feature 1").nextElementSibling?.textContent).toBe("Gateway");
    expect(screen.getByText("Feature 2").nextElementSibling?.textContent).toBe("HTTPRoute");
  });

  it("leaves out the supported features when the status has none", () => {
    renderGatewayClass({ controllerName: "example.com/controller" }, {});

    expect(screen.queryByText("Supported Features")).toBeNull();
  });
});
