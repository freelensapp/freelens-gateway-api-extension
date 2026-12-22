// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BackendTLSPolicyDetails } from "./backend-tls-policy-details-v1";

import type { BackendTLSPolicy } from "../../api/k8s";

afterEach(() => {
  cleanup();
});

function renderPolicy(options?: Record<string, string>) {
  const object = {
    spec: { targetRefs: [], validation: { hostname: "example.com", wellKnownCACertificates: "System" }, options },
    getNs: () => "default",
  } as unknown as BackendTLSPolicy;

  render(<BackendTLSPolicyDetails object={object} />);
}

describe("BackendTLSPolicyDetails", () => {
  it("shows the keys and values of the options", () => {
    renderPolicy({ "example.com/min-version": "1.3", "example.com/ciphers": "modern" });

    const options = screen.getByText("Options", { selector: "dt" }).nextElementSibling;

    expect([...(options?.children ?? [])].map((option) => option.textContent)).toEqual([
      "example.com/min-version=1.3",
      "example.com/ciphers=modern",
    ]);
  });

  it("leaves the options out when the policy has none", () => {
    renderPolicy();

    expect(screen.queryByText("Options")).toBeNull();
  });
});
