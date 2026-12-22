import { Renderer } from "@freelensapp/extensions";
import { ReferenceLink } from "./reference-link";

import type { BackendObjectReference } from "../../api/k8s/types";

const {
  Component: { DrawerItem },
} = Renderer;

export interface BackendReferenceDetailsProps {
  object: Renderer.K8sApi.KubeObject;
  backendRef: BackendObjectReference;
}

// The fields of a reference to one backend, as a tracing provider and an
// external authorization have it.
export function BackendReferenceDetails({ object, backendRef }: BackendReferenceDetailsProps) {
  const group = backendRef.group ?? "";
  const kind = backendRef.kind ?? "Service";

  return (
    <>
      <DrawerItem name="Backend">
        <ReferenceLink
          object={object}
          group={group}
          kind={kind}
          name={backendRef.name}
          namespace={backendRef.namespace ?? object.getNs()}
        />
      </DrawerItem>
      <DrawerItem name="Group">{group || "-"}</DrawerItem>
      <DrawerItem name="Kind">{kind}</DrawerItem>
      <DrawerItem name="Namespace" hidden={!backendRef.namespace}>
        {backendRef.namespace}
      </DrawerItem>
      <DrawerItem name="Port" hidden={backendRef.port === undefined}>
        {backendRef.port}
      </DrawerItem>
    </>
  );
}
