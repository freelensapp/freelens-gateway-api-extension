// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BackendTLSPolicyDetails } from "./backend-tls-policy-details-v1";
import { BackendTLSPolicyDetails as BackendTLSPolicyDetails_v1alpha3 } from "./backend-tls-policy-details-v1alpha3";

import type { ComponentType } from "react";

import type { BackendTLSPolicySpec, BackendTLSPolicyStatus } from "../../api/k8s/backend-tls-policy-v1";

afterEach(() => {
  cleanup();
});

const panels = {
  "BackendTLSPolicy v1": BackendTLSPolicyDetails,
  "BackendTLSPolicy v1alpha3": BackendTLSPolicyDetails_v1alpha3,
};

const spec: BackendTLSPolicySpec = {
  targetRefs: [{ group: "", kind: "Service", name: "web" }],
  validation: { hostname: "example.com", wellKnownCACertificates: "System" },
};

const getItem = (name: string) => screen.getByText(name, { selector: "dt" }).nextElementSibling;

describe.each(Object.entries(panels))("the panel of %s", (_name, Details) => {
  function renderPolicy(options?: Record<string, string>, status?: BackendTLSPolicyStatus) {
    const Panel = Details as unknown as ComponentType<{ object: unknown }>;

    render(<Panel object={{ spec: { ...spec, options }, status, getNs: () => "default" }} />);
  }

  it("shows the target and the validation", () => {
    renderPolicy();

    expect(screen.getByText("web")).toBeDefined();
    expect(getItem("Hostname")?.textContent).toBe("example.com");
    expect(getItem("Well-Known CA Certificates")?.textContent).toBe("System");
  });

  it("shows the keys and values of the options", () => {
    renderPolicy({ "example.com/min-version": "1.3", "example.com/ciphers": "modern" });

    expect([...(getItem("Options")?.children ?? [])].map((option) => option.textContent)).toEqual([
      "example.com/min-version=1.3",
      "example.com/ciphers=modern",
    ]);
  });

  it("leaves the options out when the policy has none", () => {
    renderPolicy();

    expect(screen.queryByText("Options")).toBeNull();
  });

  // `conditions` is optional in Gateway API v1.1 to v1.3.
  it("shows an ancestor without conditions", () => {
    renderPolicy(undefined, { ancestors: [{ ancestorRef: { name: "gateway" }, controllerName: "example.com/one" }] });

    expect(getItem("Controller Name")?.textContent).toBe("example.com/one");
    expect(getItem("Conditions")?.textContent).toBe("-");
  });
});
