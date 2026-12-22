import { Renderer } from "@freelensapp/extensions";
import { type BackendTLSPolicySpec, type BackendTLSPolicyStatus } from "./backend-tls-policy-v1";
import { type GatewayKubeObjectCRD } from "./types";

export class BackendTLSPolicy extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  BackendTLSPolicyStatus,
  BackendTLSPolicySpec
> {
  declare kind: "BackendTLSPolicy";
  declare apiVersion: "gateway.networking.k8s.io/v1alpha3";

  static readonly kind = "BackendTLSPolicy";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.k8s.io/v1alpha3/backendtlspolicies";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.k8s.io/v1alpha3"],
    plural: "backendtlspolicies",
    singular: "backendtlspolicy",
    shortNames: ["btlspolicy"],
    title: "Backend TLS Policies",
  };
}

export class BackendTLSPolicyApi extends Renderer.K8sApi.KubeApi<BackendTLSPolicy> {}
export class BackendTLSPolicyStore extends Renderer.K8sApi.KubeObjectStore<BackendTLSPolicy, BackendTLSPolicyApi> {}
