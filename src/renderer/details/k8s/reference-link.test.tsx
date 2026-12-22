// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BackendTLSValidation } from "./backend-tls-validation";
import { GatewayDetails } from "./gateway-details-v1";
import { ReferenceLink } from "./reference-link";

import type { Gateway } from "../../api/k8s";

const object = { getId: () => "id", getNs: () => "default" } as unknown as Renderer.K8sApi.KubeObject;

const bundle = { group: "certificates.k8s.io", kind: "ClusterTrustBundle", name: "bundle" };
const configMap = { group: "", kind: "ConfigMap", name: "config-map" };

const clusterTrustBundleApi = {
  apiGroup: "certificates.k8s.io",
  kind: "ClusterTrustBundle",
  apiVersionWithGroup: "certificates.k8s.io/v1beta1",
  isNamespaced: false,
};
const configMapApi = { apiGroup: "", kind: "ConfigMap", apiVersionWithGroup: "v1", isNamespaced: true };

// The stub's API registry is empty. A test registers the APIs of the host by
// spying on `getApi`.
function register(...apis: (typeof configMapApi)[]) {
  vi.spyOn(Renderer.K8sApi.apiManager, "getApi").mockImplementation((pathOrCallback) =>
    typeof pathOrCallback === "function" ? (apis.find((api) => pathOrCallback(api as never)) as never) : undefined,
  );
}

/** The namespace of the link with the name, as the stub of the host's link shows it. */
const linkNamespace = (name: string) => screen.getByText(name, { selector: "a" }).dataset.namespace;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ReferenceLink", () => {
  it("links to a namespaced kind in the namespace", () => {
    register(configMapApi);
    render(<ReferenceLink object={object} {...configMap} namespace="default" />);

    expect(linkNamespace("config-map")).toBe("default");
  });

  it("leaves the namespace out of a link to a cluster-scoped kind", () => {
    register(clusterTrustBundleApi);
    render(<ReferenceLink object={object} {...bundle} namespace="default" />);

    expect(linkNamespace("bundle")).toBeUndefined();
  });

  it("shows the name alone when the host has no API for the kind", () => {
    render(<ReferenceLink object={object} {...bundle} namespace="default" />);

    expect(screen.getByText("bundle").tagName).toBe("SPAN");
  });
});

describe("the CA certificate references", () => {
  it("of a BackendTLSPolicy and an XBackend link to a ClusterTrustBundle without a namespace", () => {
    register(clusterTrustBundleApi, configMapApi);
    render(
      <BackendTLSValidation
        object={object}
        validation={{ hostname: "example.com", caCertificateRefs: [bundle, configMap] }}
      />,
    );

    expect(linkNamespace("bundle")).toBeUndefined();
    expect(linkNamespace("config-map")).toBe("default");
    expect(screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent])).toEqual(
      [
        ["Hostname", "example.com"],
        ["certificates.k8s.io/ClusterTrustBundle", "bundle"],
        ["ConfigMap", "config-mapCertificatesShow"],
      ],
    );
  });

  it("of the frontend of a Gateway link to a ClusterTrustBundle without a namespace", () => {
    const portBundle = { ...bundle, name: "port-bundle" };
    const portConfigMap = { ...configMap, name: "port-config-map" };

    register(clusterTrustBundleApi, configMapApi);
    render(
      <GatewayDetails
        object={
          {
            getId: () => "id",
            getNs: () => "default",
            spec: {
              gatewayClassName: "example",
              listeners: [],
              tls: {
                frontend: {
                  default: { validation: { caCertificateRefs: [bundle, { ...configMap, namespace: "shared" }] } },
                  perPort: [{ port: 8443, tls: { validation: { caCertificateRefs: [portBundle, portConfigMap] } } }],
                },
              },
            },
          } as unknown as Gateway
        }
      />,
    );

    expect(linkNamespace("bundle")).toBeUndefined();
    expect(linkNamespace("port-bundle")).toBeUndefined();
    expect(linkNamespace("config-map")).toBe("shared");
    expect(linkNamespace("port-config-map")).toBe("default");
    // Of the two ConfigMaps only.
    expect(screen.getAllByText("Certificates")).toHaveLength(2);
  });
});
