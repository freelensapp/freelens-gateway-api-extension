// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GatewayDetails } from "./gateway-details-v1";

import type { Gateway, GatewaySpec, GatewayStatus } from "../../api/k8s/gateway-v1";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderGateway({ spec, status }: { spec?: Partial<GatewaySpec>; status?: GatewayStatus }) {
  const object = {
    getId: () => "id",
    getNs: () => "default",
    spec: { gatewayClassName: "example", listeners: [], ...spec },
    status,
  } as unknown as Gateway;

  render(<GatewayDetails object={object} />);
}

/** The content of the item with the name, one entry per line of it. */
function itemLines(name: string) {
  const content = screen.getByText(name, { selector: "dt" }).nextElementSibling;

  return [...(content?.children ?? [])].map((line) => line.textContent);
}

describe("GatewayDetails", () => {
  it("shows every address of the status", () => {
    renderGateway({
      status: { addresses: [{ type: "Hostname", value: "gateway.example.com" }, { value: "192.0.2.1" }] },
    });

    expect(itemLines("Addresses")).toEqual(["Hostname: gateway.example.com", "IPAddress: 192.0.2.1"]);
    expect(screen.queryByText("Spec Addresses")).toBeNull();
  });

  it("keeps the requested addresses of the spec apart from those of the status", () => {
    renderGateway({
      spec: { addresses: [{ value: "192.0.2.10" }] },
      status: { addresses: [{ value: "192.0.2.1" }] },
    });

    expect(itemLines("Addresses")).toEqual(["IPAddress: 192.0.2.1"]);
    expect(screen.getByText("Spec Addresses")).toBeDefined();
    expect(screen.getByText("Address 1").nextElementSibling?.textContent).toBe("IPAddress: 192.0.2.10");
  });

  it("shows the routability of an address only when it is set", () => {
    renderGateway({
      spec: { addresses: [{ type: "Hostname", routability: "example.com/private" }] },
      status: {
        addresses: [
          { value: "192.0.2.1", routability: "Cluster" },
          { value: "192.0.2.2", routability: "" },
          { value: "192.0.2.3" },
        ],
      },
    });

    expect(itemLines("Addresses")).toEqual([
      "IPAddress: 192.0.2.1 (Routability: Cluster)",
      "IPAddress: 192.0.2.2",
      "IPAddress: 192.0.2.3",
    ]);
    expect(screen.getByText("Address 1").nextElementSibling?.textContent).toBe(
      "Hostname: - (Routability: example.com/private)",
    );
  });

  it.each(["True", "False", "Unknown"])("shows the condition AddressesAssigned with the status %s", (status) => {
    renderGateway({ status: { conditions: [{ type: "AddressesAssigned", status }] } });

    expect(screen.getByText("Addresses Assigned").nextElementSibling?.textContent).toBe(status);
  });

  it("leaves out the condition AddressesAssigned when the controller does not report it", () => {
    renderGateway({ status: { conditions: [{ type: "Accepted", status: "True" }] } });

    expect(screen.queryByText("Addresses Assigned")).toBeNull();
    expect(screen.getByText("Programmed").nextElementSibling?.textContent).toBe("Unknown");
  });

  it.each([undefined, {}, { listeners: [], attachedListenerSets: 0 }])(
    "has no section for the status %j, which has nothing to show there",
    (status) => {
      renderGateway({ status });

      expect(screen.queryByText("Status")).toBeNull();
    },
  );

  it.each([
    [{ attachedListenerSets: 2 }, "Attached Listener Sets", "2"],
    [
      { listeners: [{ name: "http", attachedRoutes: 0, supportedKinds: [], conditions: [] }] },
      "Listener http Attached Routes",
      "0",
    ],
  ])("has a section for the status %j", (status, name, content) => {
    renderGateway({ status });

    expect(screen.getByText("Status")).toBeDefined();
    expect(screen.getByText(name).nextElementSibling?.textContent).toBe(content);
  });

  it("shows a dash for a Gateway that has no address yet, also when it requests one", () => {
    renderGateway({ spec: { addresses: [{ value: "192.0.2.10" }] } });

    expect(itemLines("Addresses")).toEqual(["-"]);
  });

  describe("the TLS configuration", () => {
    const secretApi = { apiGroup: "", kind: "Secret", apiVersionWithGroup: "v1", isNamespaced: true };
    const configMapApi = { ...secretApi, kind: "ConfigMap" };
    const configMap = { group: "", kind: "ConfigMap", name: "frontend-ca" };

    // The stub's API registry is empty, and a reference is a link only for a registered kind.
    function registerApis() {
      vi.spyOn(Renderer.K8sApi.apiManager, "getApi").mockImplementation((pathOrCallback) =>
        typeof pathOrCallback === "function"
          ? ([secretApi, configMapApi].find((api) => pathOrCallback(api as never)) as never)
          : undefined,
      );
    }

    /** The name and the namespace of every link in the item. */
    const getLinks = (name: string) =>
      [
        ...(screen.getByText(name, { selector: "dt" }).nextElementSibling?.querySelectorAll<HTMLElement>("a") ?? []),
      ].map((link) => [link.textContent, link.dataset.namespace]);

    it.each<[string, Partial<GatewaySpec>]>([
      ["spec.tls.backend, since v1.4", { tls: { backend: { clientCertificateRef: { name: "client" } } } }],
      ["spec.backendTLS, in v1.2 and v1.3", { backendTLS: { clientCertificateRef: { name: "client" } } }],
    ])("links to the client certificate of %s", (_field, spec) => {
      registerApis();
      renderGateway({ spec });

      expect(getLinks("Backend Client Cert")).toEqual([["client", "default"]]);
      expect(screen.getByText("Certificates")).toBeDefined();
    });

    it("links to the client certificate in another namespace", () => {
      registerApis();
      renderGateway({ spec: { backendTLS: { clientCertificateRef: { name: "client", namespace: "certificates" } } } });

      expect(getLinks("Backend Client Cert")).toEqual([["client", "certificates"]]);
    });

    it("shows the frontend validation of the whole Gateway, since v1.4, apart from the listeners", () => {
      registerApis();
      renderGateway({
        spec: {
          listeners: [{ name: "https", port: 443, protocol: "HTTPS", tls: {} }],
          tls: { frontend: { default: { validation: { caCertificateRefs: [configMap], mode: "AllowValidOnly" } } } },
        },
      });

      expect(screen.getByText("Frontend Validation Mode").nextElementSibling?.textContent).toBe("AllowValidOnly");
      expect(getLinks("Frontend CA Certs")).toEqual([["frontend-ca", "default"]]);
      expect(screen.queryByText("TLS Frontend CA Certs")).toBeNull();
    });

    it("shows the frontend validation of v1.1 to v1.3 with its listener, without a mode", () => {
      registerApis();
      renderGateway({
        spec: {
          listeners: [
            {
              name: "validated",
              port: 443,
              protocol: "HTTPS",
              tls: {
                frontendValidation: {
                  caCertificateRefs: [configMap, { ...configMap, name: "other-ca", namespace: "certificates" }],
                },
              },
            },
            { name: "plain", port: 8443, protocol: "HTTPS", tls: { frontendValidation: {} } },
          ],
        },
      });

      // One item only, as the second listener has no certificates.
      expect(getLinks("TLS Frontend CA Certs")).toEqual([
        ["frontend-ca", "default"],
        ["other-ca", "certificates"],
      ]);
      expect(screen.getAllByText("Certificates")).toHaveLength(2);
      expect(
        screen.getByText("validated").compareDocumentPosition(screen.getByText("TLS Frontend CA Certs")) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        screen.getByText("plain").compareDocumentPosition(screen.getByText("TLS Frontend CA Certs")) &
          Node.DOCUMENT_POSITION_PRECEDING,
      ).toBeTruthy();
      expect(screen.queryByText("TLS")).toBeNull();
      expect(screen.queryByText("Frontend CA Certs")).toBeNull();
      expect(screen.queryByText("Frontend Validation Mode")).toBeNull();
    });

    it("shows no frontend of the whole Gateway next to the client certificate of v1.2 and v1.3", () => {
      renderGateway({ spec: { backendTLS: { clientCertificateRef: { name: "client" } } } });

      expect(screen.getByText("TLS")).toBeDefined();
      expect(screen.queryByText("Frontend CA Certs")).toBeNull();
      expect(screen.queryByText("Frontend Validation Mode")).toBeNull();
    });

    it.each<Partial<GatewaySpec>>([{}, { backendTLS: {} }])("has no section for %j", (spec) => {
      renderGateway({ spec });

      expect(screen.queryByText("TLS")).toBeNull();
      expect(screen.queryByText("Backend Client Cert")).toBeNull();
    });
  });
});
