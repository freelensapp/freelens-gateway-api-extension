import { Renderer } from "@freelensapp/extensions";
import { ReferenceCertificates } from "./reference-certificates";

import type { BackendTLSPolicyValidation, SubjectAltName } from "../../api/k8s/types";

const {
  Component: { DrawerItem, DrawerTitle },
  Util: { createReactKey },
} = Renderer;

function formatSubjectAltName(subjectAltName: SubjectAltName): string {
  const value = subjectAltName.type === "URI" ? subjectAltName.uri : subjectAltName.hostname;

  return `${subjectAltName.type}: ${value ?? "-"}`;
}

export interface BackendTLSValidationProps {
  object: Renderer.K8sApi.KubeObject;
  validation: BackendTLSPolicyValidation | undefined;
}

// The TLS validation of a backend, as a BackendTLSPolicy and the TLS of an
// XBackend have it. The CA references are items, not rows of a table: the
// certificates below one do not fit in a cell.
export function BackendTLSValidation({ object, validation }: BackendTLSValidationProps) {
  const caCertRefs = validation?.caCertificateRefs ?? [];
  const subjectAltNames = validation?.subjectAltNames ?? [];

  return (
    <>
      <DrawerTitle>Validation</DrawerTitle>
      <DrawerItem name="Hostname">{validation?.hostname ?? "-"}</DrawerItem>
      <DrawerItem name="Well-Known CA Certificates" hidden={!validation?.wellKnownCACertificates}>
        {validation?.wellKnownCACertificates}
      </DrawerItem>
      <DrawerItem name="Subject Alt Names" hidden={subjectAltNames.length === 0}>
        {subjectAltNames.map(formatSubjectAltName).join(", ")}
      </DrawerItem>

      <DrawerTitle>CA Cert Refs</DrawerTitle>
      {caCertRefs.length > 0 ? (
        caCertRefs.map(({ group, kind, name }) => (
          <DrawerItem key={createReactKey({ group, kind, name })} name={group ? `${group}/${kind}` : kind}>
            <ReferenceCertificates object={object} group={group} kind={kind} name={name} namespace={object.getNs()} />
          </DrawerItem>
        ))
      ) : (
        <DrawerItem name="CA Cert Refs">-</DrawerItem>
      )}
    </>
  );
}
