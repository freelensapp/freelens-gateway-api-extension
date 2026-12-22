import { Renderer } from "@freelensapp/extensions";
import { type HTTPHeader } from "../k8s/http-route-v1";
import {
  type BackendObjectReference,
  type Fraction,
  type GatewayKubeObjectCRD,
  type LocalObjectReference,
  type PolicyStatus,
} from "../k8s/types";

export type TracingMode = "Enabled" | "Disabled" | "ImplementationDefault";

export type ParentBasedSamplingMode = "Enabled" | "Disabled" | "ImplementationDefault";

export type AttributeSourceType = "Header" | "Literal" | "Attribute";

export interface TracingProvider {
  backendRef: BackendObjectReference;
  /** a value can be a credential, so it is shown only on request */
  headers?: HTTPHeader[];
}

export interface ParentBasedSampling {
  /** default: `"ImplementationDefault"` */
  mode?: ParentBasedSamplingMode;
  /** only when `mode` is `"Enabled"`; unset: 100% */
  samplingRate?: Fraction;
}

export interface Attribute {
  name: string;
  sourceType: AttributeSourceType;
  /** set if and only if `sourceType` is `"Header"` */
  headerName?: string;
  /** set if and only if `sourceType` is `"Literal"` */
  literalValue?: string;
  /** set if and only if `sourceType` is `"Attribute"` */
  attributeKey?: string;
}

/** Every field but `mode` can be set only when `mode` is `"Enabled"`. */
export interface TracingConfig {
  /** default: `"ImplementationDefault"` */
  mode?: TracingMode;
  /** set if and only if `mode` is `"Enabled"` */
  provider?: TracingProvider;
  /** unset: the default of the implementation */
  samplingRate?: Fraction;
  parentBasedSampling?: ParentBasedSampling;
  /** unset: the default of the implementation */
  serviceName?: string;
  /** unset: the default of the implementation */
  spanName?: string;
  attributes?: Attribute[];
}

export interface TelemetryPolicySpec {
  targetRefs: LocalObjectReference[];
  tracing?: TracingConfig;
}

export interface TelemetryPolicyStatus extends PolicyStatus {}

// The kind and name of every target, as in the ancestors of the details.
export function formatTargetRefs(spec: TelemetryPolicySpec | undefined): string {
  return spec?.targetRefs.map(({ kind, name }) => `${kind} ${name}`).join(", ") || "-";
}

export function getTracingMode(spec: TelemetryPolicySpec | undefined): TracingMode {
  return spec?.tracing?.mode ?? "ImplementationDefault";
}

// `Type: value`, where the value is the field that belongs to the source type.
export function formatAttributeSource(attribute: Attribute): string {
  const values: Record<AttributeSourceType, string | undefined> = {
    Header: attribute.headerName,
    Literal: attribute.literalValue,
    Attribute: attribute.attributeKey,
  };

  return `${attribute.sourceType}: ${values[attribute.sourceType] ?? "-"}`;
}

export class XTelemetryPolicy extends Renderer.K8sApi.LensExtensionKubeObject<
  Renderer.K8sApi.KubeObjectMetadata,
  TelemetryPolicyStatus,
  TelemetryPolicySpec
> {
  declare kind: "XTelemetryPolicy";
  declare apiVersion: "gateway.networking.x-k8s.io/v1alpha1";

  static readonly kind = "XTelemetryPolicy";
  static readonly namespaced = true;
  static readonly apiBase = "/apis/gateway.networking.x-k8s.io/v1alpha1/xtelemetrypolicies";
  static readonly crd: GatewayKubeObjectCRD = {
    apiVersions: ["gateway.networking.x-k8s.io/v1alpha1"],
    plural: "xtelemetrypolicies",
    singular: "xtelemetrypolicy",
    shortNames: ["xtelemetrypolicy"],
    title: "Telemetry Policies",
  };
}

export class XTelemetryPolicyApi extends Renderer.K8sApi.KubeApi<XTelemetryPolicy> {}
export class XTelemetryPolicyStore extends Renderer.K8sApi.KubeObjectStore<XTelemetryPolicy, XTelemetryPolicyApi> {}
