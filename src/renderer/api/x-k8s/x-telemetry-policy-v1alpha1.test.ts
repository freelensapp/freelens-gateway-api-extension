import { describe, expect, it } from "vitest";
import { type Attribute, formatAttributeSource, formatTargetRefs, getTracingMode } from "./x-telemetry-policy-v1alpha1";

const gateway = { group: "gateway.networking.k8s.io", kind: "Gateway", name: "public" };

describe("the targets of a policy", () => {
  it("are the kind and name of each", () => {
    expect(formatTargetRefs({ targetRefs: [gateway] })).toBe("Gateway public");
    expect(formatTargetRefs({ targetRefs: [gateway, { ...gateway, name: "internal" }] })).toBe(
      "Gateway public, Gateway internal",
    );
  });

  it("are a dash without any", () => {
    expect(formatTargetRefs({ targetRefs: [] })).toBe("-");
    expect(formatTargetRefs(undefined)).toBe("-");
  });
});

describe("the tracing mode of a policy", () => {
  it("is the mode of the spec", () => {
    expect(getTracingMode({ targetRefs: [gateway], tracing: { mode: "Disabled" } })).toBe("Disabled");
  });

  it("is the default of the implementation when it is not set", () => {
    expect(getTracingMode({ targetRefs: [gateway], tracing: {} })).toBe("ImplementationDefault");
    expect(getTracingMode({ targetRefs: [gateway] })).toBe("ImplementationDefault");
  });
});

describe("the source of an attribute", () => {
  it.each<[Omit<Attribute, "name">, string]>([
    [{ sourceType: "Header", headerName: "X-User-ID" }, "Header: X-User-ID"],
    [{ sourceType: "Literal", literalValue: "production" }, "Literal: production"],
    [{ sourceType: "Attribute", attributeKey: "http.request.method" }, "Attribute: http.request.method"],
    [{ sourceType: "Header" }, "Header: -"],
  ])("is the field of its type: %o", (source, text) => {
    expect(formatAttributeSource({ name: "attribute", ...source })).toBe(text);
  });
});
