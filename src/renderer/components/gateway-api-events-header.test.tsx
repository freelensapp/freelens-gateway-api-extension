// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { customizeEventsHeader } from "./gateway-api-events-header";

afterEach(() => {
  cleanup();
});

// The placeholders the host's list layout passes to the customizer.
const placeholders = {
  title: <h5>Gateway API Events</h5>,
  info: <span>3 items</span>,
  filters: <span>filters</span>,
  searchProps: { placeholder: "Search Events..." },
};

function renderHeader(header: ReturnType<typeof customizeEventsHeader>) {
  render(
    <>
      {header.title}
      {header.info}
      {header.filters}
    </>,
  );
}

describe("customizeEventsHeader", () => {
  it("keeps the host's placeholders of the full list, with no limit of the event store", () => {
    const header = customizeEventsHeader(placeholders, { shown: 3, total: 3 });

    expect(header).toBe(placeholders);

    renderHeader(header);

    expect(screen.getByText("Gateway API Events")).toBeDefined();
    expect(screen.getByText("3 items")).toBeDefined();
    expect(screen.queryByText(/Limited to/)).toBeNull();
    expect(document.querySelector(".help-icon")).toBeNull();
  });

  it("shows the title alone in the compact list when it shows every event", () => {
    const header = customizeEventsHeader(placeholders, { compact: true, shown: 3, total: 3 });

    expect(header).toEqual({ title: placeholders.title });
  });

  it("shows how many events the compact list shows when it does not show all of them", () => {
    const header = customizeEventsHeader(placeholders, { compact: true, shown: 10, total: 25 });

    expect(Object.keys(header).sort()).toEqual(["info", "title"]);

    renderHeader(header);

    expect(screen.getByText("Gateway API Events")).toBeDefined();
    expect(screen.getByText("(10 of 25)")).toBeDefined();
    expect(screen.queryByText("3 items")).toBeNull();
  });

  it("shows the errors of the event store in the compact list, whose header replaces the host's warning", () => {
    const header = customizeEventsHeader(placeholders, {
      compact: true,
      shown: 0,
      total: 0,
      loadErrors: ["events is forbidden"],
      listCount: 1,
    });

    expect(Object.keys(header).sort()).toEqual(["info", "title"]);

    renderHeader(header);

    expect(screen.getByText("Failed to load")).toBeDefined();
    expect(screen.getByText("events is forbidden")).toBeDefined();
    expect(screen.queryByText(/ of /)).toBeNull();
  });

  it("shows the events that could be read as partly loaded, next to their number", () => {
    const header = customizeEventsHeader(placeholders, {
      compact: true,
      shown: 10,
      total: 25,
      loadErrors: ["events is forbidden"],
      listCount: 2,
    });

    renderHeader(header);

    expect(screen.getByText("(10 of 25)")).toBeDefined();
    expect(screen.getByText("Partly loaded")).toBeDefined();
  });

  it("shows events read from some namespaces as partly loaded, also without a Gateway API event among them", () => {
    const header = customizeEventsHeader(placeholders, {
      compact: true,
      shown: 0,
      total: 0,
      loadErrors: ["events is forbidden in restricted"],
      listCount: 3,
    });

    renderHeader(header);

    expect(screen.getByText("Partly loaded")).toBeDefined();
    expect(screen.queryByText("Failed to load")).toBeNull();
  });

  it("shows the events as failed to load when every list failed", () => {
    const header = customizeEventsHeader(placeholders, {
      compact: true,
      shown: 0,
      total: 0,
      loadErrors: ["events is forbidden in one", "events is forbidden in two"],
      listCount: 2,
    });

    renderHeader(header);

    expect(screen.getByText("Failed to load")).toBeDefined();
    expect(screen.queryByText("Partly loaded")).toBeNull();
  });
});
