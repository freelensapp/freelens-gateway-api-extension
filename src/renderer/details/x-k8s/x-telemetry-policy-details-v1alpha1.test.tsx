// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { XTelemetryPolicyDetails } from "./x-telemetry-policy-details-v1alpha1";

import type { XTelemetryPolicy } from "../../api/x-k8s";
import type { TelemetryPolicyStatus, TracingConfig } from "../../api/x-k8s/x-telemetry-policy-v1alpha1";

afterEach(() => {
  cleanup();
});

function policy(
  tracing: TracingConfig,
  { id = "policy", status }: { id?: string; status?: TelemetryPolicyStatus } = {},
) {
  return {
    spec: { targetRefs: [{ group: "", kind: "Service", name: "target" }], tracing },
    status,
    getId: () => id,
    getNs: () => "default",
  } as unknown as XTelemetryPolicy;
}

/** The items of the panel, by their names. */
function getItems() {
  return Object.fromEntries(
    screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );
}

const withHeader = (value: string): TracingConfig => ({
  mode: "Enabled",
  provider: { backendRef: { name: "collector" }, headers: [{ name: "Authorization", value }] },
});

describe("XTelemetryPolicyDetails", () => {
  it("shows every field of an enabled tracing", () => {
    render(
      <XTelemetryPolicyDetails
        object={policy(
          {
            mode: "Enabled",
            provider: { backendRef: { name: "collector", namespace: "observability", port: 4317 } },
            samplingRate: { numerator: 5 },
            parentBasedSampling: { mode: "Enabled", samplingRate: { numerator: 1, denominator: 4 } },
            serviceName: "edge",
            spanName: "edge request",
            attributes: [
              { name: "user.id", sourceType: "Header", headerName: "X-User-ID" },
              { name: "environment", sourceType: "Literal", literalValue: "production" },
              { name: "method", sourceType: "Attribute", attributeKey: "http.request.method" },
            ],
          },
          {
            status: {
              ancestors: [
                {
                  controllerName: "example.net/controller",
                  ancestorRef: { name: "gateway" },
                  conditions: [
                    { type: "Accepted", status: "True" },
                    { type: "ResolvedRefs", status: "False", reason: "BackendNotFound" },
                  ],
                },
              ],
            },
          },
        )}
      />,
    );

    expect(screen.getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "Group",
      "Kind",
      "Name",
      "-",
      "Service",
      "target",
    ]);
    expect(screen.getByText("target").tagName).toBe("A");
    expect(screen.getByText("collector").tagName).toBe("A");
    expect(getItems()).toMatchObject({
      Accepted: "True",
      Mode: "Enabled",
      "Sampling Rate": "5%",
      "Service Name": "edge",
      "Span Name": "edge request",
      "Parent Based Mode": "Enabled",
      "Parent Based Sampling Rate": "25% (1/4)",
      Backend: "collector",
      Kind: "Service",
      Namespace: "observability",
      Port: "4317",
      "user.id": "Header: X-User-ID",
      environment: "Literal: production",
      method: "Attribute: http.request.method",
      Ancestor: "gateway",
      Conditions: "Accepted: True, ResolvedRefs: False (BackendNotFound)",
    });
  });

  it("shows only the mode of a tracing that is not enabled", () => {
    render(<XTelemetryPolicyDetails object={policy({})} />);

    expect(getItems()).toEqual({ Accepted: "Unknown", Mode: "ImplementationDefault", Ancestors: "-" });
  });

  it("shows the rate of the parent based sampling only when it is enabled, 100% by default", () => {
    render(<XTelemetryPolicyDetails object={policy({ mode: "Enabled", parentBasedSampling: { mode: "Enabled" } })} />);
    expect(getItems()).toMatchObject({ "Parent Based Sampling Rate": "100%" });

    cleanup();
    render(<XTelemetryPolicyDetails object={policy({ mode: "Enabled", parentBasedSampling: {} })} />);
    expect(getItems()).toMatchObject({ "Parent Based Mode": "ImplementationDefault" });
    expect(getItems()).not.toHaveProperty("Parent Based Sampling Rate");
  });

  it("has the value of a provider header in the page only on request", () => {
    const { container } = render(<XTelemetryPolicyDetails object={policy(withHeader("first-value"))} />);

    expect(getItems()).toHaveProperty("Authorization");
    expect(container.innerHTML).not.toContain("first-value");

    fireEvent.click(screen.getByText("Show"));
    expect(getItems().Authorization).toContain("first-value");

    fireEvent.click(screen.getByText("Hide"));
    expect(container.innerHTML).not.toContain("first-value");
  });

  it("hides the values again for another policy", () => {
    const { container, rerender } = render(<XTelemetryPolicyDetails object={policy(withHeader("first-value"))} />);

    fireEvent.click(screen.getByText("Show"));
    rerender(<XTelemetryPolicyDetails object={policy(withHeader("second-value"), { id: "other" })} />);

    expect(getItems()).toHaveProperty("Authorization");
    expect(container.innerHTML).not.toContain("second-value");
  });
});
