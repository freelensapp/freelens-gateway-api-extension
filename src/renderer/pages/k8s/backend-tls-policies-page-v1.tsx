import { BackendTLSPolicy } from "../../api/k8s/backend-tls-policy-v1";
import { BackendTLSPoliciesList } from "./backend-tls-policies-list";

export function BackendTLSPoliciesPage() {
  return <BackendTLSPoliciesList model={BackendTLSPolicy} />;
}
