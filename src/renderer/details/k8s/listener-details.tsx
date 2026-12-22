import { Renderer } from "@freelensapp/extensions";
import { formatGroupKinds, type Listener, type ListenerFilter } from "../../api/k8s/gateway-v1";
import { formatSelector } from "../../api/k8s/types";
import styles from "./common.module.scss";
import { ExternalAuthDetails } from "./external-auth";
import { FilterTitle } from "./filter-title";
import { ReferenceLink } from "./reference-link";

import type { ListenerEntry } from "../../api/k8s/listenerset-v1";

const {
  Component: { DrawerItem, DrawerItemLabels, Icon },
  Util: { createReactKey },
} = Renderer;

interface ListenerFilterDetailsProps {
  object: Renderer.K8sApi.KubeObject;
  filter: ListenerFilter;
}

function ListenerFilterDetails({ object, filter }: ListenerFilterDetailsProps) {
  const { externalAuth, extensionRef } = filter;

  return (
    <>
      {externalAuth && <ExternalAuthDetails object={object} externalAuth={externalAuth} />}
      {extensionRef && (
        <>
          <DrawerItem name="Group">{extensionRef.group || "-"}</DrawerItem>
          <DrawerItem name="Kind">{extensionRef.kind}</DrawerItem>
          <DrawerItem name="Name">
            <ReferenceLink
              object={object}
              group={extensionRef.group}
              kind={extensionRef.kind}
              name={extensionRef.name}
              namespace={object.getNs()}
            />
          </DrawerItem>
        </>
      )}
    </>
  );
}

export interface ListenerDetailsProps {
  object: Renderer.K8sApi.KubeObject;
  listener: Listener | ListenerEntry;
}

// A listener of the spec, as a Gateway and a ListenerSet have it.
export function ListenerDetails({ object, listener }: ListenerDetailsProps) {
  const { tls, allowedRoutes, filters } = listener;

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
      <DrawerItem name="TLS Certs" hidden={!tls?.certificateRefs?.length} labelsOnly>
        {tls?.certificateRefs?.map((certificateRef) => (
          <div key={createReactKey(certificateRef)}>
            <ReferenceLink
              object={object}
              group={certificateRef.group ?? ""}
              kind={certificateRef.kind ?? "Secret"}
              name={certificateRef.name}
              namespace={certificateRef.namespace ?? object.getNs()}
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
      {/* Last, as an item below them would look like one of a filter. The list can have the same filter twice. */}
      {filters?.requests?.map((filter, index) => (
        <div key={`filter-${index}`}>
          <FilterTitle index={index} type={filter.type} />
          <ListenerFilterDetails object={object} filter={filter} />
        </div>
      ))}
    </div>
  );
}
