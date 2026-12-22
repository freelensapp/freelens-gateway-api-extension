// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SessionPersistenceDetails } from "./session-persistence";

import type { SessionPersistence } from "../../api/k8s/types";

afterEach(() => {
  cleanup();
});

/** The items of the panel, by their names. */
function renderItems(sessionPersistence: SessionPersistence) {
  render(<SessionPersistenceDetails sessionPersistence={sessionPersistence} />);

  return Object.fromEntries(
    screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );
}

describe("SessionPersistenceDetails", () => {
  it("shows the cookie of v1.7", () => {
    expect(
      renderItems({
        type: "Cookie",
        absoluteTimeout: "1h",
        cookie: { name: "session", path: "/app", lifetimeType: "Permanent" },
      }),
    ).toEqual({
      Type: "Cookie",
      "Cookie Name": "session",
      "Cookie Path": "/app",
      "Cookie Lifetime Type": "Permanent",
      "Absolute Timeout": "1h",
    });
  });

  it("shows the header of v1.7", () => {
    expect(renderItems({ type: "Header", header: { name: "X-Session" } })).toEqual({
      Type: "Header",
      "Header Name": "X-Session",
    });
  });

  it("shows the cookie and the session name of v1.6", () => {
    expect(renderItems({ sessionName: "session", cookieConfig: {} })).toEqual({
      Type: "Cookie",
      "Cookie Name": "session",
      "Cookie Lifetime Type": "Session",
    });
    cleanup();
    expect(renderItems({ type: "Header", sessionName: "X-Session" })).toEqual({
      Type: "Header",
      "Header Name": "X-Session",
    });
  });

  it("shows the idle timeout of v1.5 and earlier", () => {
    expect(renderItems({ sessionName: "session", absoluteTimeout: "1h", idleTimeout: "10m" })).toEqual({
      Type: "Cookie",
      "Cookie Name": "session",
      "Absolute Timeout": "1h",
      "Idle Timeout": "10m",
    });
  });

  it("shows only the type when nothing else is set", () => {
    expect(renderItems({})).toEqual({ Type: "Cookie" });
  });
});
