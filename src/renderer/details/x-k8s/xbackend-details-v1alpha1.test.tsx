// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { XBackendDetails } from "./xbackend-details-v1alpha1";

import type { XBackend } from "../../api/x-k8s";
import type { BackendSpec, BackendStatus } from "../../api/x-k8s/xbackend-v1alpha1";

afterEach(() => {
  cleanup();
});

/** The items of the panel, by their names. */
function renderItems(spec: BackendSpec, status?: BackendStatus) {
  render(<XBackendDetails object={{ spec, status, getNs: () => "default" } as unknown as XBackend} />);

  return Object.fromEntries(
    screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );
}

describe("XBackendDetails", () => {
  it("shows a backend of v1.7 that selects its endpoints", () => {
    const items = renderItems(
      {
        type: "EndpointSelector",
        endpointSelector: { matchLabels: { app: "web", tier: "backend" } },
        port: { number: 50051 },
        protocol: "GRPC",
        sessionPersistence: { type: "Cookie", cookie: { name: "session" } },
      },
      {
        ancestors: [
          {
            controllerName: "example.net/controller",
            ancestorRef: { name: "gateway" },
            conditions: [{ type: "Accepted", status: "True" }],
          },
        ],
      },
    );

    expect(items).toMatchObject({
      Accepted: "True",
      "Endpoint Selector": "app=web, tier=backend",
      Port: "50051",
      Protocol: "GRPC",
      "Cookie Name": "session",
      Ancestor: "gateway",
      Conditions: "Accepted: True",
    });
    expect(items).not.toHaveProperty("Hostname");
  });

  it("shows a backend of v1.6 with an external hostname", () => {
    const items = renderItems(
      { type: "ExternalHostname", externalHostname: { hostname: "example.com" }, port: { name: "https", port: 443 } },
      { parents: [{ controllerName: "example.net/controller", parentRef: { name: "gateway" } }] },
    );

    expect(items).toMatchObject({
      Accepted: "Unknown",
      Hostname: "example.com",
      Port: "443 (https)",
      Ancestor: "gateway",
      Conditions: "-",
    });
    expect(items).not.toHaveProperty("Endpoint Selector");
    expect(screen.queryByText("Session Persistence")).toBeNull();
  });
});
