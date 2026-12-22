// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GatewayDetails } from "./gateway-details-v1";
import { ListenerSetDetails } from "./listener-set-details-v1";

import type { Gateway, ListenerSet } from "../../api/k8s";
import type { Listener } from "../../api/k8s/gateway-v1";

afterEach(() => {
  cleanup();
});

/** The items of the panel, by their names. */
function getItems() {
  return Object.fromEntries(
    screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );
}

const metadata = { getId: () => "id", getNs: () => "default" };

const panels: [string, (listener: Listener) => void][] = [
  [
    "GatewayDetails",
    (listener) => {
      const object = { ...metadata, spec: { gatewayClassName: "example", listeners: [listener] } };

      render(<GatewayDetails object={object as unknown as Gateway} />);
    },
  ],
  [
    "ListenerSetDetails",
    (listener) => {
      const object = { ...metadata, spec: { parentRef: { name: "gateway" }, listeners: [listener] } };

      render(<ListenerSetDetails object={object as unknown as ListenerSet} />);
    },
  ],
];

// Both panels show a listener with the same component.
describe.each(panels)("a listener in %s", (_name, renderListener) => {
  it("shows the namespaces and the kinds of the routes it allows", () => {
    renderListener({
      name: "http",
      port: 80,
      protocol: "HTTP",
      allowedRoutes: {
        namespaces: { from: "Selector", selector: { matchLabels: { team: "web", stage: "production" } } },
        kinds: [{ kind: "HTTPRoute" }, { group: "", kind: "Example" }],
      },
    });

    expect(screen.getByText("http")).toBeDefined();
    expect(getItems()).toMatchObject({
      Listener: "HTTP:80 *",
      "Allowed Routes Namespaces From": "Selector",
      "Allowed Routes Selector": "team=web, stage=production",
      "Allowed Route Kinds": "gateway.networking.k8s.io/HTTPRoute, Example",
    });
  });

  it("shows the TLS configuration", () => {
    renderListener({
      name: "https",
      port: 443,
      protocol: "HTTPS",
      hostname: "example.com",
      tls: { certificateRefs: [{ name: "certificate" }], options: { "example.com/min-version": "1.3" } },
    });

    expect(getItems()).toMatchObject({
      Listener: "HTTPS:443 example.com",
      "TLS Mode": "Terminate",
      "TLS Options": "example.com/min-version=1.3",
    });
    expect(screen.getByText("certificate", { selector: "a" })).toBeDefined();
  });

  it("offers the certificates of every secret, and none of another kind", () => {
    renderListener({
      name: "https",
      port: 443,
      protocol: "HTTPS",
      tls: {
        certificateRefs: [
          { name: "one" },
          { name: "two", kind: "Secret", namespace: "other" },
          { name: "three", group: "example.com", kind: "Certificate" },
        ],
      },
    });

    const item = screen.getByText("TLS Certs").nextElementSibling;

    expect([...(item?.children ?? [])].map((reference) => reference.textContent)).toEqual([
      "oneCertificatesShow",
      "twoCertificatesShow",
      "three",
    ]);
  });

  it("shows the request filters in their order", () => {
    renderListener({
      name: "http",
      port: 80,
      protocol: "HTTP",
      filters: {
        requests: [
          { type: "ExtensionRef", extensionRef: { group: "example.com", kind: "Projection", name: "claims" } },
          {
            type: "ExternalAuth",
            externalAuth: { protocol: "HTTP", backendRef: { name: "auth", port: 80 }, http: {} },
          },
        ],
      },
    });

    // The items of a filter are below its title, in one element with it.
    const filterTerms = (title: string) =>
      [...(screen.getByText(title).parentElement?.parentElement?.querySelectorAll("dt") ?? [])].map((term) => [
        term.textContent,
        term.nextElementSibling?.textContent,
      ]);

    expect(filterTerms("Filter 1: ExtensionRef")).toEqual([
      ["Group", "example.com"],
      ["Kind", "Projection"],
      ["Name", "claims"],
    ]);
    expect(filterTerms("Filter 2: ExternalAuth")).toEqual([
      ["Protocol", "HTTP"],
      ["Backend", "auth"],
      ["Group", "-"],
      ["Kind", "Service"],
      ["Port", "80"],
      ["Allowed Headers", "-"],
      ["Allowed Response Headers", "None"],
    ]);
  });

  it("leaves out what the listener does not have", () => {
    renderListener({ name: "http", port: 80, protocol: "HTTP" });

    const items = getItems();

    expect(items).toMatchObject({ "Allowed Routes Namespaces From": "-" });
    expect(items).not.toHaveProperty("Allowed Routes Selector");
    expect(items).not.toHaveProperty("Allowed Route Kinds");
    expect(items).not.toHaveProperty("TLS Mode");
    expect(screen.queryByText(/^Filter 1/)).toBeNull();
  });
});
