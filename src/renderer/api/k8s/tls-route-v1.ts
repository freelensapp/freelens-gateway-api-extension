import { Renderer } from "@freelensapp/extensions";
import { type BackendRef, type CommonRouteSpec, type GatewayKubeObjectCRD, type RouteStatus } from "./types";

// The types of the rule, the spec and the status are those of v1alpha3 and
// v1alpha2 too: the versions have the same fields.

export interface TLSRouteRule {
  /** since v1.2 */
  name?: string;
  /** optional until v1.3, required since v1.4, which still serves an object written before without it */
  backendRefs?: BackendRef[];
}

export interface TLSRouteSpec extends CommonRouteSpec {
  /** required by v1 and v1alpha3, but v1alpha2 serves the same objects and does not require it; unset: any hostname */
  hostnames?: string[];
  rules: TLSRouteRule[];
}

export interface TLSRouteStatus extends RouteStatus {}

/** A TLSRoute of any version, for the code that the panels and pages of the versions share. */
export type TLSRouteObject = Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  TLSRouteStatus,
  TLSRouteSpec
>;

export class TLSRoute extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  TLSRouteStatus,
  TLSRouteSpec
> {
  declare kind: "TLSRoute";
  declare apiVersion: "gateway.networking.k8s.io/v1";

  static readonly kind = "TLSRoute";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.k8s.io/v1/tlsroutes";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.k8s.io/v1"],
    plural: "tlsroutes",
    singular: "tlsroute",
    title: "TLS Routes",
  };
}

export class TLSRouteApi extends Renderer.K8sApi.KubeApi<TLSRoute> {}
export class TLSRouteStore extends Renderer.K8sApi.KubeObjectStore<TLSRoute, TLSRouteApi> {}
