// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { getLoadErrorMessage, LoadErrors } from "./load-errors";

afterEach(() => {
  cleanup();
});

// An error of `store.loadErrors` as the host makes it for a list that failed:
// its `cause` is what the request rejected with, here the Status of the API
// server.
const forbidden = new Error("Failed to load /apis/gateway.networking.k8s.io/v1/httproutes", {
  cause: {
    message:
      'httproutes.gateway.networking.k8s.io is forbidden: cannot list resource "httproutes" in the namespace "restricted"',
  },
});

describe("getLoadErrorMessage", () => {
  it("joins the message of an error with the messages of its causes", () => {
    const error = new Error("Failed to load /apis/gateway.networking.k8s.io/v1/gateways", {
      cause: new Error("request failed", { cause: "ECONNRESET" }),
    });

    expect(getLoadErrorMessage(error)).toBe(
      "Failed to load /apis/gateway.networking.k8s.io/v1/gateways: request failed: ECONNRESET",
    );
  });

  it("takes the message of a cause that is not an Error, such as the Status of the API server", () => {
    expect(getLoadErrorMessage(forbidden)).toBe(
      'Failed to load /apis/gateway.networking.k8s.io/v1/httproutes: httproutes.gateway.networking.k8s.io is forbidden: cannot list resource "httproutes" in the namespace "restricted"',
    );
  });

  it("shows any other value as a string", () => {
    expect(getLoadErrorMessage(404)).toBe("404");
  });
});

describe("LoadErrors", () => {
  it("renders nothing without errors", () => {
    const { container } = render(<LoadErrors errors={[]}>Failed to load</LoadErrors>);

    expect(container.innerHTML).toBe("");
  });

  it("shows what failed, with each error once in the tooltip of its icon", () => {
    render(<LoadErrors errors={["one failed", "two failed", "one failed"]}>Partly loaded</LoadErrors>);

    expect(screen.getByText("Partly loaded")).toBeDefined();
    expect(screen.getAllByText("one failed")).toHaveLength(1);
    expect(screen.getAllByText("two failed")).toHaveLength(1);
  });
});
