import { Renderer } from "@freelensapp/extensions";
import { type BackendTLSPolicyValidation, type GatewayKubeObjectCRD, type PolicyStatus } from "./types";

// The types of the spec and the status are those of v1alpha3 too: the versions
// have the same fields.

export interface LocalPolicyTargetReference {
  group: string;
  kind: string;
  name: string;
}

export interface LocalPolicyTargetReferenceWithSectionName extends LocalPolicyTargetReference {
  sectionName?: string;
}

export interface BackendTLSPolicySpec {
  targetRefs: LocalPolicyTargetReferenceWithSectionName[];
  validation: BackendTLSPolicyValidation;
  /** since v1.2 */
  options?: Record<string, string>;
}

export interface BackendTLSPolicyStatus extends PolicyStatus {}

/** A BackendTLSPolicy of any version, for the code that the panels and pages of the versions share. */
export type BackendTLSPolicyObject = Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  BackendTLSPolicyStatus,
  BackendTLSPolicySpec
>;

export class BackendTLSPolicy extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  BackendTLSPolicyStatus,
  BackendTLSPolicySpec
> {
  declare kind: "BackendTLSPolicy";
  declare apiVersion: "gateway.networking.k8s.io/v1";

  static readonly kind = "BackendTLSPolicy";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.k8s.io/v1/backendtlspolicies";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.k8s.io/v1"],
    plural: "backendtlspolicies",
    singular: "backendtlspolicy",
    shortNames: ["btlspolicy"],
    title: "Backend TLS Policies",
  };
}

export class BackendTLSPolicyApi extends Renderer.K8sApi.KubeApi<BackendTLSPolicy> {}
export class BackendTLSPolicyStore extends Renderer.K8sApi.KubeObjectStore<BackendTLSPolicy, BackendTLSPolicyApi> {}
