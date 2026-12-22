import { Renderer } from "@freelensapp/extensions";
import { type GatewayCondition, type GatewayKubeObjectCRD } from "./types";

export interface ParametersReference {
  group: string;
  kind: string;
  name: string;
  namespace?: string;
}

export interface GatewayClassSpec {
  controllerName: string;
  parametersRef?: ParametersReference;
  description?: string;
}

/** an entry of `status.supportedFeatures`, since v1.2 */
export interface SupportedFeature {
  name: string;
}

export interface GatewayClassStatus {
  conditions?: GatewayCondition[];
  /** a list of the names alone in v1.1 */
  supportedFeatures?: SupportedFeature[] | string[];
}

// The names of the supported features, which v1.1 has without an object around
// each.
export function getSupportedFeatureNames(status: GatewayClassStatus | undefined): string[] | undefined {
  return status?.supportedFeatures?.map((feature) => (typeof feature === "string" ? feature : feature.name));
}

export class GatewayClass extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  GatewayClassStatus,
  GatewayClassSpec
> {
  declare kind: "GatewayClass";
  declare apiVersion: "gateway.networking.k8s.io/v1";

  static readonly kind = "GatewayClass";
  static readonly namespaced = false;
  static readonly apiBase = "/apis/gateway.networking.k8s.io/v1/gatewayclasses";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.k8s.io/v1"],
    plural: "gatewayclasses",
    singular: "gatewayclass",
    shortNames: ["gc"],
    title: "Gateway Classes",
  };
}

export class GatewayClassApi extends Renderer.K8sApi.KubeApi<GatewayClass> {}
export class GatewayClassStore extends Renderer.K8sApi.KubeObjectStore<GatewayClass, GatewayClassApi> {}
