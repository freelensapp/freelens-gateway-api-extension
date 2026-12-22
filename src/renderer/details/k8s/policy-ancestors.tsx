import { ReferenceStatuses } from "./reference-statuses";

import type { Renderer } from "@freelensapp/extensions";

import type { PolicyAncestorStatus } from "../../api/k8s/types";

/** An ancestor of a policy, or of an XBackend, which can have no conditions. */
export interface AncestorStatus extends Omit<PolicyAncestorStatus, "conditions"> {
  conditions?: PolicyAncestorStatus["conditions"];
}

export interface PolicyAncestorsProps {
  object: Renderer.K8sApi.KubeObject;
  ancestors: AncestorStatus[];
}

// The ancestors in the status of a policy or an XBackend.
export function PolicyAncestors({ object, ancestors }: PolicyAncestorsProps) {
  const statuses = ancestors.map(({ ancestorRef, ...status }) => ({ reference: ancestorRef, ...status }));

  return <ReferenceStatuses object={object} title="Ancestors" name="Ancestor" statuses={statuses} />;
}
