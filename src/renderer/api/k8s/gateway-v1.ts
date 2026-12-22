import { Renderer } from "@freelensapp/extensions";
import { type HTTPExternalAuthFilter } from "./http-route-v1";
import {
  type GatewayCondition,
  type GatewayDefaultScope,
  type GatewayKubeObjectCRD,
  type LocalObjectReference,
  type ObjectReference,
  type SecretObjectReference,
} from "./types";

export type ProtocolType = "HTTP" | "HTTPS" | "TCP" | "TLS" | "UDP";

export type FromNamespaces = "All" | "Selector" | "Same" | "None";

export type TLSModeType = "Terminate" | "Passthrough";

export interface ListenerTLSConfig {
  /** default: `"Terminate"` */
  mode?: TLSModeType;
  certificateRefs?: SecretObjectReference[];
  options?: Record<string, string>;
}

/** Of one listener, without a mode; its successor `spec.tls.frontend` is of the whole Gateway. */
export interface ListenerFrontendTLSValidation {
  caCertificateRefs?: ObjectReference[];
}

/** The TLS configuration of a listener of a Gateway; a ListenerSet never had `frontendValidation`. */
export interface GatewayListenerTLSConfig extends ListenerTLSConfig {
  /** until v1.3 */
  frontendValidation?: ListenerFrontendTLSValidation;
}

export interface RouteNamespaces {
  from?: FromNamespaces;
  selector?: Renderer.K8sApi.LabelSelector;
}

export interface RouteGroupKind {
  /** default: `"gateway.networking.k8s.io"` */
  group?: string;
  kind: string;
}

// `group/kind` of every kind, or the kind alone for the core group.
export function formatGroupKinds(kinds: RouteGroupKind[] | undefined): string {
  if (!kinds || kinds.length === 0) {
    return "-";
  }

  return kinds
    .map((entry) => {
      const group = entry.group ?? "gateway.networking.k8s.io";
      return group ? `${group}/${entry.kind}` : entry.kind;
    })
    .join(", ");
}

export interface AllowedRoutes {
  namespaces?: RouteNamespaces;
  kinds?: RouteGroupKind[];
}

export type ListenerFilterType = "ExternalAuth" | "ExtensionRef";

export interface ListenerFilter {
  type: ListenerFilterType;
  /** set if and only if `type` is `"ExternalAuth"` */
  externalAuth?: HTTPExternalAuthFilter;
  /** set if and only if `type` is `"ExtensionRef"` */
  extensionRef?: LocalObjectReference;
}

export interface ListenerFilters {
  requests?: ListenerFilter[];
}

export interface Listener {
  name: string;
  hostname?: string;
  port: number;
  protocol: ProtocolType;
  tls?: GatewayListenerTLSConfig;
  allowedRoutes?: AllowedRoutes;
  /** only when `protocol` is `"HTTP"` or `"HTTPS"` */
  filters?: ListenerFilters;
}

export interface ListenerNamespaces {
  from?: FromNamespaces;
  selector?: Renderer.K8sApi.LabelSelector;
}

export interface AllowedListeners {
  namespaces?: ListenerNamespaces;
}

export interface GatewaySpecAddress {
  /** default: `"IPAddress"` */
  type?: string;
  value?: string;
  /** `"Cluster"` or a domain-prefixed value; unset or empty: the default of the implementation */
  routability?: string;
}

export interface LocalParametersReference {
  group: string;
  kind: string;
  name: string;
}

export interface GatewayInfrastructure {
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  parametersRef?: LocalParametersReference;
}

export interface GatewayBackendTLS {
  clientCertificateRef?: SecretObjectReference;
}

export type FrontendValidationModeType = "AllowValidOnly" | "AllowInsecureFallback";

export interface FrontendTLSValidation {
  caCertificateRefs: ObjectReference[];
  /** default: `"AllowValidOnly"` */
  mode?: FrontendValidationModeType;
}

export interface TLSConfig {
  validation?: FrontendTLSValidation;
}

export interface TLSPortConfig {
  port: number;
  tls: TLSConfig;
}

export interface FrontendTLSConfig {
  default: TLSConfig;
  perPort?: TLSPortConfig[];
}

export interface GatewayTLSConfig {
  backend?: GatewayBackendTLS;
  frontend?: FrontendTLSConfig;
}

export interface GatewaySpec {
  gatewayClassName: string;
  listeners: Listener[];
  addresses?: GatewaySpecAddress[];
  infrastructure?: GatewayInfrastructure;
  allowedListeners?: AllowedListeners;
  /** since v1.4 */
  tls?: GatewayTLSConfig;
  /** since v1.2, until v1.3; `tls.backend` since v1.4 */
  backendTLS?: GatewayBackendTLS;
  /** default: `"None"` */
  defaultScope?: GatewayDefaultScope;
}

// The certificate that the Gateway presents to its backends, which v1.2 and
// v1.3 have in `backendTLS`.
export function getBackendClientCertificateRef(spec: GatewaySpec): SecretObjectReference | undefined {
  return spec.tls?.backend?.clientCertificateRef ?? spec.backendTLS?.clientCertificateRef;
}

export interface GatewayStatusAddress {
  /** default: `"IPAddress"` */
  type?: string;
  value: string;
  /** `"Cluster"` or a domain-prefixed value; unset or empty: the default of the implementation */
  routability?: string;
}

export interface ListenerStatus {
  name: string;
  supportedKinds?: RouteGroupKind[];
  attachedRoutes: number;
  conditions: Renderer.K8sApi.Condition[];
}

export interface GatewayStatus {
  addresses?: GatewayStatusAddress[];
  conditions?: GatewayCondition[];
  listeners?: ListenerStatus[];
  attachedListenerSets?: number;
}

export class Gateway extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  GatewayStatus,
  GatewaySpec
> {
  declare kind: "Gateway";
  declare apiVersion: "gateway.networking.k8s.io/v1";

  static readonly kind = "Gateway";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.k8s.io/v1/gateways";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.k8s.io/v1"],
    plural: "gateways",
    singular: "gateway",
    shortNames: ["gtw"],
    title: "Gateways",
  };
}

export class GatewayApi extends Renderer.K8sApi.KubeApi<Gateway> {}
export class GatewayStore extends Renderer.K8sApi.KubeObjectStore<Gateway, GatewayApi> {}
