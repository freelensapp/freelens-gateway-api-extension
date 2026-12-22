import { BackendTLSPolicy } from "../../api/k8s/backend-tls-policy-v1alpha3";
import { BackendTLSPoliciesList } from "./backend-tls-policies-list";

export function BackendTLSPoliciesPage() {
  return <BackendTLSPoliciesList model={BackendTLSPolicy} />;
}
