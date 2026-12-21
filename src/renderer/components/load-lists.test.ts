import { describe, expect, it } from "vitest";
import { getListCount, hasEveryListFailed } from "./load-lists";

describe("getListCount", () => {
  it("counts one list for a cluster-scoped kind, whatever the namespaces", () => {
    expect(getListCount(false, ["one", "two", "three"], false)).toBe(1);
    expect(getListCount(false, [], false)).toBe(1);
  });

  it("counts one list for a namespaced kind that the host lists at once, cluster-wide", () => {
    expect(getListCount(true, ["one", "two", "three"], true)).toBe(1);
  });

  it("counts one list per namespace otherwise", () => {
    expect(getListCount(true, ["one", "two", "three"], false)).toBe(3);
    expect(getListCount(true, ["one"], false)).toBe(1);
  });
});

describe("hasEveryListFailed", () => {
  it("is false without errors", () => {
    expect(hasEveryListFailed(0, 3)).toBe(false);
    expect(hasEveryListFailed(0, 0)).toBe(false);
  });

  it("is false when some list was read", () => {
    expect(hasEveryListFailed(2, 3)).toBe(false);
  });

  it("is true when there is an error for every list", () => {
    expect(hasEveryListFailed(3, 3)).toBe(true);
    expect(hasEveryListFailed(1, 1)).toBe(true);
  });
});
