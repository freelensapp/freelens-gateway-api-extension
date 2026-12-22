import { describe, expect, it } from "vitest";
import { formatMirroredRequests, formatPathModifier } from "./http-route-v1";

const backendRef = { name: "mirror" };

describe("formatPathModifier", () => {
  it("shows the value of the type", () => {
    expect(formatPathModifier({ type: "ReplaceFullPath", replaceFullPath: "/new" })).toBe("ReplaceFullPath: /new");
    expect(formatPathModifier({ type: "ReplacePrefixMatch", replacePrefixMatch: "/v2" })).toBe(
      "ReplacePrefixMatch: /v2",
    );
  });

  it("tells an empty value, which removes the prefix, from one that is not set", () => {
    expect(formatPathModifier({ type: "ReplacePrefixMatch", replacePrefixMatch: "" })).toBe(
      "ReplacePrefixMatch: (empty)",
    );
    expect(formatPathModifier({ type: "ReplacePrefixMatch" })).toBe("ReplacePrefixMatch: -");
  });
});

describe("formatMirroredRequests", () => {
  it("shows a percentage, also of 0", () => {
    expect(formatMirroredRequests({ backendRef, percent: 25 })).toBe("25%");
    expect(formatMirroredRequests({ backendRef, percent: 0 })).toBe("0%");
  });

  it("shows a fraction", () => {
    expect(formatMirroredRequests({ backendRef, fraction: { numerator: 1, denominator: 3 } })).toBe("33.3333% (1/3)");
    expect(formatMirroredRequests({ backendRef, fraction: { numerator: 0 } })).toBe("0%");
  });

  it("is undefined when neither is set", () => {
    expect(formatMirroredRequests({ backendRef })).toBeUndefined();
  });
});
