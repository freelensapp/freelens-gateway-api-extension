import { Renderer } from "@freelensapp/extensions";
import { type TLSRouteSpec, type TLSRouteStatus } from "./tls-route-v1";
import { type GatewayKubeObjectCRD } from "./types";

export class TLSRoute extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  TLSRouteStatus,
  TLSRouteSpec
> {
  declare kind: "TLSRoute";
  declare apiVersion: "gateway.networking.k8s.io/v1alpha3";

  static readonly kind = "TLSRoute";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.k8s.io/v1alpha3/tlsroutes";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.k8s.io/v1alpha3"],
    plural: "tlsroutes",
    singular: "tlsroute",
    title: "TLS Routes",
  };
}

export class TLSRouteApi extends Renderer.K8sApi.KubeApi<TLSRoute> {}
export class TLSRouteStore extends Renderer.K8sApi.KubeObjectStore<TLSRoute, TLSRouteApi> {}
