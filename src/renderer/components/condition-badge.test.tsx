// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ConditionBadge } from "./condition-badge";

afterEach(() => {
  cleanup();
});

function badgeText(object: { status?: unknown }) {
  return render(<ConditionBadge object={object} type="Accepted" />).container.textContent;
}

describe("ConditionBadge", () => {
  it.each(["True", "False", "Unknown"])("shows a condition that is %s", (status) => {
    expect(badgeText({ status: { conditions: [{ type: "Accepted", status }] } })).toBe(status);
  });

  it("shows a condition that is missing as Unknown", () => {
    expect(badgeText({})).toBe("Unknown");
    expect(badgeText({ status: { parents: [] } })).toBe("Unknown");
  });

  it("shows a route that one of its parents has accepted as True", () => {
    const parents = ["False", "True"].map((status) => ({ conditions: [{ type: "Accepted", status }] }));

    expect(badgeText({ status: { parents } })).toBe("True");
  });
});
