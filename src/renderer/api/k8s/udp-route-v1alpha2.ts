import { Renderer } from "@freelensapp/extensions";
import { type BackendRef, type CommonRouteSpec, type GatewayKubeObjectCRD, type RouteStatus } from "./types";

export interface UDPRouteRule {
  name?: string;
  /** optional until v1.3, required since v1.4, which still serves an object written before without it */
  backendRefs?: BackendRef[];
}

export interface UDPRouteSpec extends CommonRouteSpec {
  rules: UDPRouteRule[];
}

export interface UDPRouteStatus extends RouteStatus {}

export class UDPRoute extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  UDPRouteStatus,
  UDPRouteSpec
> {
  declare kind: "UDPRoute";
  declare apiVersion: "gateway.networking.k8s.io/v1alpha2";

  static readonly kind = "UDPRoute";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.k8s.io/v1alpha2/udproutes";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.k8s.io/v1alpha2"],
    plural: "udproutes",
    singular: "udproute",
    title: "UDP Routes",
  };
}

export class UDPRouteApi extends Renderer.K8sApi.KubeApi<UDPRoute> {}
export class UDPRouteStore extends Renderer.K8sApi.KubeObjectStore<UDPRoute, UDPRouteApi> {}
