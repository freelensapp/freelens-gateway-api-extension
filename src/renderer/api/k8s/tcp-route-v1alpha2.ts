import { Renderer } from "@freelensapp/extensions";
import { type BackendRef, type CommonRouteSpec, type GatewayKubeObjectCRD, type RouteStatus } from "./types";

export interface TCPRouteRule {
  name?: string;
  /** optional until v1.3, required since v1.4, which still serves an object written before without it */
  backendRefs?: BackendRef[];
}

export interface TCPRouteSpec extends CommonRouteSpec {
  rules: TCPRouteRule[];
}

export interface TCPRouteStatus extends RouteStatus {}

export class TCPRoute extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  TCPRouteStatus,
  TCPRouteSpec
> {
  declare kind: "TCPRoute";
  declare apiVersion: "gateway.networking.k8s.io/v1alpha2";

  static readonly kind = "TCPRoute";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.k8s.io/v1alpha2/tcproutes";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.k8s.io/v1alpha2"],
    plural: "tcproutes",
    singular: "tcproute",
    title: "TCP Routes",
  };
}

export class TCPRouteApi extends Renderer.K8sApi.KubeApi<TCPRoute> {}
export class TCPRouteStore extends Renderer.K8sApi.KubeObjectStore<TCPRoute, TCPRouteApi> {}
