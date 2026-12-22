import { Renderer } from "@freelensapp/extensions";
import {
  type AllowedRoutes,
  type ListenerFilters,
  type ListenerTLSConfig,
  type ProtocolType,
  type RouteGroupKind,
} from "./gateway-v1";
import { type GatewayKubeObjectCRD } from "./types";

export interface ParentGatewayReference {
  /** default: `"gateway.networking.k8s.io"` */
  group?: string;
  /** default: `"Gateway"` */
  kind?: string;
  name: string;
  namespace?: string;
}

export interface ListenerEntry {
  name: string;
  hostname?: string;
  port: number;
  protocol: ProtocolType;
  tls?: ListenerTLSConfig;
  allowedRoutes?: AllowedRoutes;
  /** only when `protocol` is `"HTTP"` or `"HTTPS"` */
  filters?: ListenerFilters;
}

export interface ListenerSetSpec {
  parentRef: ParentGatewayReference;
  listeners: ListenerEntry[];
}

export interface ListenerEntryStatus {
  name: string;
  supportedKinds?: RouteGroupKind[];
  attachedRoutes: number;
  conditions: Renderer.K8sApi.Condition[];
}

export interface ListenerSetStatus {
  conditions?: Renderer.K8sApi.Condition[];
  listeners?: ListenerEntryStatus[];
}

export class ListenerSet extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  ListenerSetStatus,
  ListenerSetSpec
> {
  declare kind: "ListenerSet";
  declare apiVersion: "gateway.networking.k8s.io/v1";

  static readonly kind = "ListenerSet";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.k8s.io/v1/listenersets";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.k8s.io/v1"],
    plural: "listenersets",
    singular: "listenerset",
    shortNames: ["lset"],
    title: "Listener Sets",
  };
}

export class ListenerSetApi extends Renderer.K8sApi.KubeApi<ListenerSet> {}
export class ListenerSetStore extends Renderer.K8sApi.KubeObjectStore<ListenerSet, ListenerSetApi> {}
