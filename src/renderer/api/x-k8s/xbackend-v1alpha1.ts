import { Renderer } from "@freelensapp/extensions";
import { getStatusEntries } from "../k8s/statuses";
import {
  type BackendTLSPolicyValidation,
  type GatewayKubeObjectCRD,
  hasTrueCondition,
  type ParentReference,
  type SecretObjectReference,
} from "../k8s/types";

export type BackendType = "ExternalHostname";

// The Go type also declares `GRPC`, which the enum of the CRD does not accept.
export type BackendProtocol = "TCP" | "HTTP" | "HTTP2" | "HTTP11" | "H2C" | "MCP";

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
