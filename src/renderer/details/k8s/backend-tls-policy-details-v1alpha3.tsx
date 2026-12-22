import { BackendTLSPolicyPanel } from "./backend-tls-policy-details";

import type { Renderer } from "@freelensapp/extensions";

import type { BackendTLSPolicy } from "../../api/k8s/backend-tls-policy-v1alpha3";

export function BackendTLSPolicyDetails({ object }: Renderer.Component.KubeObjectDetailsProps<BackendTLSPolicy>) {
  return <BackendTLSPolicyPanel object={object} />;
}
