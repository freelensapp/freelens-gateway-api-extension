import { Renderer } from "@freelensapp/extensions";
import { formatGroupKinds, type Listener } from "../../api/k8s/gateway-v1";
import { formatSelector } from "../../api/k8s/types";
import styles from "./common.module.scss";
import { Filters } from "./filters";
import { ReferenceCertificates } from "./reference-certificates";
import { ReferenceLink } from "./reference-link";

import type { ListenerEntry } from "../../api/k8s/listenerset-v1";

const {
  Component: { DrawerItem, DrawerItemLabels, Icon },
  Util: { createReactKey },
} = Renderer;

export interface ListenerDetailsProps {
  object: Renderer.K8sApi.KubeObject;
  listener: Listener | ListenerEntry;
}

// A listener of the spec, as a Gateway and a ListenerSet have it.
export function ListenerDetails({ object, listener }: ListenerDetailsProps) {
  const { tls, allowedRoutes, filters } = listener;
  // Only a listener of a Gateway has it, until v1.3.
  const frontendValidation = tls && "frontendValidation" in tls ? tls.frontendValidation : undefined;

  return (
    <div className={styles.details}>
      <div className={styles.title}>
        <Icon small material="list" />
        <span>{listener.name}</span>
      </div>
      <DrawerItem name="Listener">{`${listener.protocol}:${listener.port} ${listener.hostname ?? "*"}`}</DrawerItem>
      <DrawerItem name="TLS Mode" hidden={!tls}>
        {tls?.mode ?? "Terminate"}
      </DrawerItem>
      <DrawerItem name="TLS Certs" hidden={!tls?.certificateRefs?.length}>
        {tls?.certificateRefs?.map((certificateRef) => (
          <ReferenceCertificates
            key={createReactKey(certificateRef)}
            object={object}
            group={certificateRef.group ?? ""}
            kind={certificateRef.kind ?? "Secret"}
            name={certificateRef.name}
            namespace={certificateRef.namespace ?? object.getNs()}
          />
        ))}
      </DrawerItem>
      <DrawerItem name="TLS Frontend CA Certs" hidden={!frontendValidation?.caCertificateRefs?.length} labelsOnly>
        {frontendValidation?.caCertificateRefs?.map((reference) => (
          <div key={createReactKey(reference)}>
            <ReferenceLink
              object={object}
              group={reference.group}
              kind={reference.kind}
              name={reference.name}
              namespace={reference.namespace ?? object.getNs()}
            />
          </div>
        ))}
      </DrawerItem>
      <DrawerItemLabels name="TLS Options" labels={tls?.options ?? {}} hidden={!tls?.options} />
      <DrawerItem name="Allowed Routes Namespaces From">{allowedRoutes?.namespaces?.from ?? "-"}</DrawerItem>
      <DrawerItem name="Allowed Routes Selector" hidden={!allowedRoutes?.namespaces?.selector}>
        {formatSelector(allowedRoutes?.namespaces?.selector)}
      </DrawerItem>
      <DrawerItem name="Allowed Route Kinds" hidden={!allowedRoutes?.kinds}>
        {formatGroupKinds(allowedRoutes?.kinds)}
      </DrawerItem>
      <Filters object={object} filters={filters?.requests} />
    </div>
  );
}
