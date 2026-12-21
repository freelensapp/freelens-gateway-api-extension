// @vitest-environment jsdom

import { Common } from "@freelensapp/extensions";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { observable, runInAction } from "mobx";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getKindLoad } from "./overview-kinds";
import { getStatuses, KindStatus, KindStatuses } from "./overview-status";

type OverviewStyle = ReturnType<typeof Common.App.Preferences.getOverviewStyle>;

// The preference, observable as the host's is.
const overviewStyle = observable.box<OverviewStyle>("charts");
const setOverviewStyle = (style: OverviewStyle) => runInAction(() => overviewStyle.set(style));

const withCondition = (status: string, reason: string) => ({
  status: { conditions: [{ type: "Accepted", status, reason }] },
});

const ready = withCondition("True", "Accepted");
const notReady = withCondition("False", "Invalid");
const inProgress = withCondition("Unknown", "Pending");
const forbidden = new Error("gateways is forbidden");

beforeEach(() => {
  setOverviewStyle("charts");
  vi.spyOn(Common.App.Preferences, "getOverviewStyle").mockImplementation(() => overviewStyle.get());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderKind(
  {
    objects = [],
    errors = [],
    listCount = 1,
  }: { objects?: { status?: unknown }[]; errors?: Error[]; listCount?: number },
  onClick = () => {},
) {
  return render(
    <KindStatuses>
      <KindStatus
        title="Gateways"
        load={getKindLoad({ contextItems: objects, loadErrors: errors }, listCount)}
        onClick={onClick}
        data-testid="gateway"
      />
    </KindStatuses>,
  );
}

describe("getStatuses", () => {
  it("counts the objects of each status, from healthy to failing", () => {
    const statuses = getStatuses([notReady, ready, {}, inProgress, ready]);

    expect(statuses.map(({ label, count, tone }) => [label, count, tone])).toEqual([
      ["Ready", 2, "healthy"],
      ["In Progress", 1, "neutral"],
      ["Unknown", 1, "neutral"],
      ["Not Ready", 1, "failing"],
    ]);
  });

  it("gives every status in the same order when it has no objects, so that the chart keeps the order", () => {
    expect(getStatuses([]).map(({ label, count }) => [label, count])).toEqual([
      ["Ready", 0],
      ["In Progress", 0],
      ["Unknown", 0],
      ["Not Ready", 0],
    ]);
  });
});

describe("KindStatus", () => {
  it("shows a chart whose title has the total and opens the list page", () => {
    const onClick = vi.fn();

    renderKind({ objects: [ready, ready, notReady] }, onClick);

    expect(screen.getByText("Ready: 2")).toBeDefined();
    expect(screen.getByText("Not Ready: 1")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Gateways (3)" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("shows a card with the total that opens the list page", () => {
    const onClick = vi.fn();

    setOverviewStyle("cards");
    renderKind({ objects: [ready, ready, notReady] }, onClick);

    expect(screen.getByTestId("gateway-total").textContent).toBe("3");

    fireEvent.click(screen.getByRole("button", { name: /^Gateways/ }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("changes the style, of the grid too, when the preference changes", () => {
    const { container } = renderKind({ objects: [ready] });
    const grid = container.firstElementChild;
    const chartsClass = grid?.className;

    expect(screen.getByTestId("gateway-title")).toBeDefined();

    act(() => setOverviewStyle("cards"));

    expect(screen.queryByTestId("gateway-title")).toBeNull();
    expect(screen.getByTestId("gateway-total")).toBeDefined();
    expect(grid?.className).not.toBe(chartsClass);

    act(() => setOverviewStyle("charts"));

    expect(screen.getByTestId("gateway-title")).toBeDefined();
    expect(screen.queryByTestId("gateway-total")).toBeNull();
    expect(grid?.className).toBe(chartsClass);
  });

  describe.each<OverviewStyle>(["charts", "cards"])("with the %s style", (style) => {
    beforeEach(() => setOverviewStyle(style));

    it("hides a kind that loaded without objects", () => {
      const { container } = renderKind({});

      expect(container.firstElementChild?.childElementCount).toBe(0);
    });

    it("shows no warning for a kind that loaded", () => {
      renderKind({ objects: [ready] });

      expect(screen.queryByText("Partly loaded")).toBeNull();
      expect(screen.queryByText("Failed to load")).toBeNull();
    });

    it("shows the objects that were read with the warning of a load that failed in part", () => {
      renderKind({ objects: [ready], errors: [forbidden], listCount: 2 });

      expect(screen.getByText("Ready: 1")).toBeDefined();
      expect(screen.getByText("Partly loaded")).toBeDefined();
      expect(screen.getByText("gateways is forbidden")).toBeDefined();
    });

    it("shows a kind without objects with the warning of a load that failed in part", () => {
      renderKind({ errors: [forbidden], listCount: 2 });

      expect(screen.getByText("None loaded")).toBeDefined();
      expect(screen.getByText("Partly loaded")).toBeDefined();
    });

    it("shows a kind without objects with the warning of a load that failed", () => {
      renderKind({ errors: [forbidden] });

      expect(screen.getByText("None loaded")).toBeDefined();
      expect(screen.getByText("Failed to load")).toBeDefined();
    });
  });
});
