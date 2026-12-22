import { describe, expect, test } from "vitest";
import { getConditionStatus, getStatusCategory, hasCondition } from "./statuses";

describe("getStatusCategory", () => {
  test("returns Unknown when there is no status", () => {
    expect(getStatusCategory({})).toBe("Unknown");
    expect(getStatusCategory({ status: undefined })).toBe("Unknown");
    expect(getStatusCategory({ status: {} })).toBe("Unknown");
  });

  test("treats a Gateway with all top-level conditions True as Ready", () => {
    expect(
      getStatusCategory({
        status: {
          conditions: [
            { type: "Accepted", status: "True", reason: "Accepted" },
            { type: "Programmed", status: "True", reason: "Programmed" },
          ],
        },
      }),
    ).toBe("Ready");
  });

  test("treats a False condition as NotReady", () => {
    expect(
      getStatusCategory({
        status: {
          conditions: [
            { type: "Accepted", status: "True", reason: "Accepted" },
            { type: "Programmed", status: "False", reason: "Invalid" },
          ],
        },
      }),
    ).toBe("NotReady");
  });

  test("treats an Unknown condition status as InProgress", () => {
    expect(
      getStatusCategory({
        status: {
          conditions: [{ type: "Accepted", status: "Unknown", reason: "Pending" }],
        },
      }),
    ).toBe("InProgress");
  });

  test("treats transient reasons as InProgress even when the status is False", () => {
    expect(
      getStatusCategory({
        status: {
          conditions: [{ type: "Programmed", status: "False", reason: "Pending" }],
        },
      }),
    ).toBe("InProgress");
  });

  test("aggregates route conditions from parents", () => {
    expect(
      getStatusCategory({
        status: {
          parents: [
            {
              conditions: [
                { type: "Accepted", status: "True", reason: "Accepted" },
                { type: "ResolvedRefs", status: "True", reason: "ResolvedRefs" },
              ],
            },
          ],
        },
      }),
    ).toBe("Ready");
  });

  test("reports a route as NotReady when any parent has a failing condition", () => {
    expect(
      getStatusCategory({
        status: {
          parents: [
            { conditions: [{ type: "Accepted", status: "True", reason: "Accepted" }] },
            { conditions: [{ type: "ResolvedRefs", status: "False", reason: "BackendNotFound" }] },
          ],
        },
      }),
    ).toBe("NotReady");
  });

  test("aggregates policy conditions from nested ancestor entries", () => {
    expect(
      getStatusCategory({
        status: {
          ancestors: [
            {
              ancestorRef: { name: "gateway" },
              controllerName: "example.com/controller",
              conditions: [{ type: "Accepted", status: "True", reason: "Accepted" }],
            },
          ],
        },
      }),
    ).toBe("Ready");
  });

  test("reports a policy as NotReady when a nested ancestor condition is False", () => {
    expect(
      getStatusCategory({
        status: {
          ancestors: [
            {
              ancestorRef: { name: "gateway" },
              controllerName: "example.com/controller",
              conditions: [{ type: "Accepted", status: "False", reason: "Invalid" }],
            },
          ],
        },
      }),
    ).toBe("NotReady");
  });

  test("reports a policy as InProgress while an ancestor condition is Pending", () => {
    expect(
      getStatusCategory({
        status: {
          ancestors: [
            {
              ancestorRef: { name: "gateway" },
              controllerName: "example.com/controller",
              conditions: [{ type: "Accepted", status: "Unknown", reason: "Pending" }],
            },
          ],
        },
      }),
    ).toBe("InProgress");
  });

  test("prefers NotReady over InProgress when both a terminal failure and an Unknown condition are present", () => {
    expect(
      getStatusCategory({
        status: {
          conditions: [
            { type: "Accepted", status: "False", reason: "Invalid" },
            { type: "Programmed", status: "Unknown", reason: "Pending" },
          ],
        },
      }),
    ).toBe("NotReady");
  });

  test.each(["GatewayNotProgrammed", "Reconciling", "NotReconciled", "Waiting", "Pending"])(
    "treats the transient reason %s as InProgress even when the status is False",
    (reason) => {
      expect(
        getStatusCategory({
          status: {
            conditions: [{ type: "Programmed", status: "False", reason }],
          },
        }),
      ).toBe("InProgress");
    },
  );

  test("treats a mix of True and Unknown conditions (no failures) as InProgress", () => {
    expect(
      getStatusCategory({
        status: {
          conditions: [
            { type: "Accepted", status: "True", reason: "Accepted" },
            { type: "Programmed", status: "Unknown", reason: "Pending" },
          ],
        },
      }),
    ).toBe("InProgress");
  });

  test("returns Unknown for a non-object status", () => {
    expect(getStatusCategory({ status: "ready" })).toBe("Unknown");
    expect(getStatusCategory({ status: 42 })).toBe("Unknown");
    expect(getStatusCategory({ status: null })).toBe("Unknown");
  });

  test("ignores conditions that are missing a status field", () => {
    expect(
      getStatusCategory({
        status: {
          conditions: [{ type: "Accepted", reason: "Accepted" }],
        },
      }),
    ).toBe("Unknown");
  });

  test("returns Unknown for empty parents, empty ancestors and empty nested condition arrays", () => {
    expect(getStatusCategory({ status: { parents: [] } })).toBe("Unknown");
    expect(getStatusCategory({ status: { parents: [{ conditions: [] }] } })).toBe("Unknown");
    expect(getStatusCategory({ status: { ancestors: [] } })).toBe("Unknown");
    expect(getStatusCategory({ status: { ancestors: [{ ancestorRef: { name: "gw" }, conditions: [] }] } })).toBe(
      "Unknown",
    );
  });
});

describe("hasCondition", () => {
  test.each(["True", "False", "Unknown"])("finds a condition with the status %s", (status) => {
    expect(hasCondition({ status: { conditions: [{ type: "Accepted", status }] } }, "Accepted")).toBe(true);
  });

  test("does not find a condition that nothing has reported", () => {
    const status = { conditions: [{ type: "Accepted", status: "True" }] };

    expect(hasCondition({}, "AddressesAssigned")).toBe(false);
    expect(hasCondition({ status }, "AddressesAssigned")).toBe(false);
  });
});

describe("getConditionStatus", () => {
  const accepted = (status: string, reason?: string) => ({ type: "Accepted", status, reason });
  const programmed = (status: string) => ({ type: "Programmed", status });

  test.each(["True", "False", "Unknown"] as const)("returns %s for a condition with that status", (status) => {
    expect(getConditionStatus({ status: { conditions: [accepted(status)] } }, "Accepted")).toBe(status);
  });

  test("returns Unknown for a condition that is missing", () => {
    expect(getConditionStatus({}, "Accepted")).toBe("Unknown");
    expect(getConditionStatus({ status: {} }, "Accepted")).toBe("Unknown");
    expect(getConditionStatus({ status: { conditions: [] } }, "Accepted")).toBe("Unknown");
    expect(getConditionStatus({ status: { conditions: [programmed("False")] } }, "Accepted")).toBe("Unknown");
  });

  test("reads the condition of the requested type among several", () => {
    const status = { conditions: [accepted("False"), programmed("True")] };

    expect(getConditionStatus({ status }, "Accepted")).toBe("False");
    expect(getConditionStatus({ status }, "Programmed")).toBe("True");
  });

  // Routes have one set of conditions per parent, policies one per ancestor.
  describe.each(["parents", "ancestors"])("with several %s", (entries) => {
    const statusOf = (...conditions: { type: string; status: string }[][]) =>
      getConditionStatus({ status: { [entries]: conditions.map((conditions) => ({ conditions })) } }, "Accepted");

    test("returns True when any of them reports True", () => {
      expect(statusOf([accepted("False")], [accepted("Unknown")], [accepted("True")])).toBe("True");
    });

    test("returns False when none reports True and any reports False", () => {
      expect(statusOf([accepted("Unknown")], [accepted("False")])).toBe("False");
      expect(statusOf([], [accepted("False")])).toBe("False");
    });

    test("returns Unknown when none reports True or False", () => {
      expect(statusOf([accepted("Unknown")], [])).toBe("Unknown");
      expect(statusOf([programmed("False")])).toBe("Unknown");
      expect(statusOf()).toBe("Unknown");
    });
  });

  // Every pair of conditions, on two parents, of the statuses and the kinds of
  // reasons that `getStatusCategory` tells apart. "" stands for a status that
  // the API does not have.
  const conditions = ["Accepted", "ResolvedRefs"].flatMap((type) =>
    ["True", "False", "Unknown", ""].flatMap((status) =>
      ["Invalid", "Pending"].map((reason) => ({ type, status, reason })),
    ),
  );
  const objects = [undefined, ...conditions].flatMap((first) =>
    [undefined, ...conditions].map((second) => ({
      status: { parents: [first, second].map((condition) => ({ conditions: condition ? [condition] : [] })) },
    })),
  );

  test("is never False for an object that the Overview counts as Unknown", () => {
    const unknown = objects.filter((object) => getStatusCategory(object) === "Unknown");

    expect(unknown.length).toBeGreaterThan(0);
    expect(unknown.filter((object) => getConditionStatus(object, "Accepted") === "False")).toEqual([]);
  });

  test("is False for an object that the Overview counts as InProgress only with a transient reason", () => {
    const differing = objects.filter(
      (object) => getStatusCategory(object) === "InProgress" && getConditionStatus(object, "Accepted") === "False",
    );
    const reasons = differing.flatMap(({ status }) =>
      status.parents
        .flatMap((parent) => parent.conditions)
        .filter(({ type, status }) => type === "Accepted" && status === "False")
        .map(({ reason }) => reason),
    );

    expect([...new Set(reasons)]).toEqual(["Pending"]);
  });
});
