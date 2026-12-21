import { Renderer } from "@freelensapp/extensions";
import { getStatusEntries } from "../k8s/statuses";
import {
  type BackendTLSPolicyValidation,
  formatSelector,
  type GatewayKubeObjectCRD,
  hasTrueCondition,
  type ParentReference,
  type SecretObjectReference,
  type SessionPersistence,
} from "../k8s/types";

/** `"EndpointSelector"` since v1.7 */
export type BackendType = "ExternalHostname" | "EndpointSelector";

/**
 * `"GRPC"` and `"WSS"` since v1.7. The Go type of v1.6 declares `GRPC` too, but
 * the enum of its CRD does not accept it.
 */
export type BackendProtocol = "TCP" | "HTTP" | "HTTP2" | "HTTP11" | "H2C" | "MCP" | "GRPC" | "WSS";

export type BackendTLSMode = "None" | "ServerOnly" | "ClientAndServer";

export interface BackendPort {
  /** since v1.7 */
  number?: number;
  /** until v1.6, which requires it */
  port?: number;
  /** until v1.6 */
  name?: string;
}

export interface ExternalHostnameBackend {
  hostname: string;
}

export interface EndpointSelectorBackend {
  matchLabels: Record<string, string>;
}

export interface BackendTLS {
  mode: BackendTLSMode;
  /** set if and only if `mode` is `"ClientAndServer"` */
  clientCertificateRef?: SecretObjectReference;
  validation?: BackendTLSPolicyValidation;
}

export interface BackendSpec {
  type: BackendType;
  port: BackendPort;
  /** set if and only if `type` is `"ExternalHostname"` */
  externalHostname?: ExternalHostnameBackend;
  /** since v1.7, set if and only if `type` is `"EndpointSelector"` */
  endpointSelector?: EndpointSelectorBackend;
  /** since v1.7, only when `type` is `"EndpointSelector"` */
  sessionPersistence?: SessionPersistence;
  /** unset: the protocol of the route or listener */
  protocol?: BackendProtocol;
  tls?: BackendTLS;
}

/** an entry of `status.ancestors`, since v1.7 */
export interface BackendAncestorStatus {
  controllerName: string;
  ancestorRef: ParentReference;
  conditions?: Renderer.K8sApi.Condition[];
}

/** an entry of `status.parents`, until v1.6 */
export interface BackendParentStatus {
  controllerName: string;
  parentRef: ParentReference;
  conditions?: Renderer.K8sApi.Condition[];
}

export interface BackendStatus {
  /** since v1.7 */
  ancestors?: BackendAncestorStatus[];
  /** until v1.6 */
  parents?: BackendParentStatus[];
}

// The ancestors of the backend, those of v1.6 in the shape of v1.7.
export function getBackendAncestors(status: BackendStatus | undefined): BackendAncestorStatus[] {
  return (getStatusEntries(status) ?? []).map((entry) =>
    "ancestorRef" in entry
      ? entry
      : { controllerName: entry.controllerName, ancestorRef: entry.parentRef, conditions: entry.conditions },
  );
}

// Whether any ancestor has accepted the backend.
export function isBackendAccepted(status: BackendStatus | undefined): boolean {
  return getBackendAncestors(status).some((ancestor) => hasTrueCondition(ancestor.conditions, "Accepted"));
}

// Where the backend leads, by its type: the external hostname or the labels of
// the endpoint selector, of which the CRD allows only one.
export function formatBackendEndpoint(spec: BackendSpec | undefined): string {
  return spec?.externalHostname?.hostname ?? formatSelector(spec?.endpointSelector);
}

export function getBackendPortNumber(port: BackendPort | undefined): number | undefined {
  return port?.number ?? port?.port;
}

// The port number, followed by the port's name when it has one.
export function formatBackendPort(port: BackendPort | undefined): string {
  const number = getBackendPortNumber(port);

  if (number === undefined) {
    return "-";
  }

  return port?.name ? `${number} (${port.name})` : String(number);
}

export class XBackend extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  BackendStatus,
  BackendSpec
> {
  declare kind: "XBackend";
  declare apiVersion: "gateway.networking.x-k8s.io/v1alpha1";

  static readonly kind = "XBackend";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.x-k8s.io/v1alpha1/xbackends";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.x-k8s.io/v1alpha1"],
    plural: "xbackends",
    singular: "xbackend",
    shortNames: ["xbackend"],
    title: "Backends",
  };
}

export class XBackendApi extends Renderer.K8sApi.KubeApi<XBackend> {}
export class XBackendStore extends Renderer.K8sApi.KubeObjectStore<XBackend, XBackendApi> {}
