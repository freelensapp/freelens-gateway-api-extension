import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { formatSelector } from "../../api/k8s/types";
import { XBackend } from "../../api/x-k8s";
import { formatBackendPort, getBackendAncestors } from "../../api/x-k8s/xbackend-v1alpha1";
import { ConditionBadge } from "../../components/condition-badge";
import { BackendTLSValidation } from "../k8s/backend-tls-validation";
import styles from "../k8s/common.module.scss";
import { PolicyAncestors } from "../k8s/policy-ancestors";
import { ReferenceLink } from "../k8s/reference-link";
import { SessionPersistenceDetails } from "../k8s/session-persistence";

const {
  Component: { DrawerItem, DrawerTitle },
} = Renderer;

export const XBackendDetails = observer((props: Renderer.Component.KubeObjectDetailsProps<XBackend>) => {
  const { object } = props;
  const objectNs = object.getNs();
  const tls = object.spec?.tls;
  const sessionPersistence = object.spec?.sessionPersistence;

  return (
    <div className={styles.details}>
      <DrawerItem name="Type">{object.spec?.type ?? "-"}</DrawerItem>
      <DrawerItem name="Accepted">
        <ConditionBadge object={object} type="Accepted" />
      </DrawerItem>
      <DrawerItem name="Hostname" hidden={!object.spec?.externalHostname}>
        {object.spec?.externalHostname?.hostname ?? "-"}
      </DrawerItem>
      <DrawerItem name="Endpoint Selector" hidden={!object.spec?.endpointSelector}>
        {formatSelector(object.spec?.endpointSelector)}
      </DrawerItem>
      <DrawerItem name="Port">{formatBackendPort(object.spec?.port)}</DrawerItem>
      <DrawerItem name="Protocol">{object.spec?.protocol ?? "-"}</DrawerItem>

      {tls && (
        <>
          <DrawerTitle>TLS</DrawerTitle>
          <DrawerItem name="Mode">{tls.mode}</DrawerItem>
          <DrawerItem name="Client Certificate" hidden={!tls.clientCertificateRef}>
            {tls.clientCertificateRef && (
              <ReferenceLink
                object={object}
                group={tls.clientCertificateRef.group ?? ""}
                kind={tls.clientCertificateRef.kind ?? "Secret"}
                name={tls.clientCertificateRef.name}
                namespace={tls.clientCertificateRef.namespace ?? objectNs}
              />
            )}
          </DrawerItem>
          {tls.validation && <BackendTLSValidation object={object} validation={tls.validation} />}
        </>
      )}

      {sessionPersistence && (
        <>
          <DrawerTitle>Session Persistence</DrawerTitle>
          <SessionPersistenceDetails sessionPersistence={sessionPersistence} />
        </>
      )}

      <PolicyAncestors object={object} ancestors={getBackendAncestors(object.status)} />
    </div>
  );
});
