import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { Gateway } from "../../api/k8s";
import styles from "./common.module.scss";
import { ReferenceLink } from "./reference-link";

import type { GatewaySpecAddress, GatewayStatusAddress, ListenerStatus } from "../../api/k8s/gateway-v1";

const {
  Component: { BadgeBoolean, DrawerItem, DrawerItemLabels, DrawerTitle, Icon, LinkToObject },
  Util: { createReactKey },
} = Renderer;

function isAccepted(object: Gateway): boolean {
  return (object.status?.conditions ?? []).some(
    (condition) => condition?.type === "Accepted" && condition?.status === "True",
  );
}

function isProgrammed(object: Gateway): boolean {
  return (object.status?.conditions ?? []).some(
    (condition) => condition?.type === "Programmed" && condition?.status === "True",
  );
}

function formatAddress(address: GatewaySpecAddress | GatewayStatusAddress): string {
  const type = address.type ?? "IPAddress";
  const value = address.value ?? "-";

  return `${type}: ${value}`;
}

function formatSelector(selector: { matchLabels?: Record<string, string | undefined> } | undefined): string {
  if (!selector?.matchLabels || Object.keys(selector.matchLabels).length === 0) {
    return "-";
  }

  return Object.entries(selector.matchLabels)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${value}`)
    .join(", ");
}

function formatGroupKinds(kinds: Array<{ group?: string; kind: string }> | undefined): string {
  if (!kinds || kinds.length === 0) {
    return "-";
  }

  return kinds
    .map((entry) => {
      const group = entry.group ?? "gateway.networking.k8s.io";
      return group ? `${group}/${entry.kind}` : entry.kind;
    })
    .join(", ");
}

function formatCondition(condition: { type?: string; status?: string }): string {
  return `${condition.type ?? "Unknown"}: ${condition.status ?? "Unknown"}`;
}

function routeRef(namespace: string | undefined, kind: string, name: string) {
  return {
    apiVersion: "gateway.networking.k8s.io/v1",
    kind,
    name,
    namespace,
  };
}

export const GatewayDetails = observer((props: Renderer.Component.KubeObjectDetailsProps<Gateway>) => {
  const { object } = props;
  const allowedListenerNamespaces = object.spec?.allowedListeners?.namespaces;
  const infrastructure = object.spec?.infrastructure;
  const clientCertificateRef = object.spec?.tls?.backend?.clientCertificateRef;
  const frontendValidation = object.spec?.tls?.frontend?.default?.validation;
  const frontendPerPort = object.spec?.tls?.frontend?.perPort ?? [];
  // The addresses the Gateway got; `spec.addresses` are the requested ones.
  const statusAddresses = object.status?.addresses ?? [];
  const listenerStatuses = (object.status?.listeners ?? []) as ListenerStatus[];

  return (
    <div className={styles.details}>
      <DrawerItem name="Gateway Class">
        <LinkToObject
          object={object}
          objectRef={routeRef(undefined, "GatewayClass", object.spec?.gatewayClassName ?? "")}
        />
      </DrawerItem>
      <DrawerItem name="Accepted">
        <BadgeBoolean value={isAccepted(object)} />
      </DrawerItem>
      <DrawerItem name="Programmed">
        <BadgeBoolean value={isProgrammed(object)} />
      </DrawerItem>
      <DrawerItem name="Addresses" labelsOnly>
        {statusAddresses.length > 0 ? (
          statusAddresses.map((address, index) => <div key={`status-address-${index}`}>{formatAddress(address)}</div>)
        ) : (
          <div>-</div>
        )}
      </DrawerItem>

      {object.spec.addresses && object.spec.addresses?.length > 0 && (
        <>
          <DrawerTitle>Spec Addresses</DrawerTitle>
          {object.spec.addresses?.map((address, index) => (
            <DrawerItem key={`spec-address-${index}`} name={`Address ${index + 1}`}>
              {formatAddress(address)}
            </DrawerItem>
          ))}
        </>
      )}

      <DrawerItem name="Default Scope">{object.spec.defaultScope ?? "None"}</DrawerItem>

      {infrastructure && (
        <>
          <DrawerTitle>Infrastructure</DrawerTitle>
          <DrawerItemLabels name="Labels" labels={infrastructure.labels ?? {}} hidden={!infrastructure.labels} />
          <DrawerItemLabels
            name="Annotations"
            labels={infrastructure.annotations ?? {}}
            hidden={!infrastructure.annotations}
          />
          {infrastructure.parametersRef && (
            <DrawerItem name="Parameters Ref">
              <DrawerItem name="Group">{infrastructure.parametersRef.group || "-"}</DrawerItem>
              <DrawerItem name="Kind">{infrastructure.parametersRef.kind}</DrawerItem>
              <DrawerItem name="Name">
                <ReferenceLink
                  object={object}
                  group={infrastructure.parametersRef.group}
                  kind={infrastructure.parametersRef.kind}
                  name={infrastructure.parametersRef.name}
                  namespace={object.getNs()}
                />
              </DrawerItem>
            </DrawerItem>
          )}
        </>
      )}

      {(allowedListenerNamespaces || object.spec?.allowedListeners) && (
        <>
          <DrawerTitle>Allowed Listeners</DrawerTitle>
          <DrawerItem name="Namespaces From">{allowedListenerNamespaces?.from ?? "-"}</DrawerItem>
          <DrawerItem name="Namespaces Selector">{formatSelector(allowedListenerNamespaces?.selector)}</DrawerItem>
        </>
      )}

      {object.spec?.tls && (
        <>
          <DrawerTitle>TLS</DrawerTitle>
          <DrawerItem name="Backend Client Cert" hidden={!clientCertificateRef}>
            {clientCertificateRef && (
              <ReferenceLink
                object={object}
                group={clientCertificateRef.group ?? ""}
                kind={clientCertificateRef.kind ?? "Secret"}
                name={clientCertificateRef.name}
                namespace={clientCertificateRef.namespace ?? object.getNs()}
              />
            )}
          </DrawerItem>
          <DrawerItem name="Frontend Validation Mode">{frontendValidation?.mode ?? "-"}</DrawerItem>
          <DrawerItem name="Frontend CA Certs" labelsOnly>
            {frontendValidation?.caCertificateRefs.length ? (
              frontendValidation.caCertificateRefs.map((reference) => (
                <div key={createReactKey(reference)}>
                  <ReferenceLink
                    object={object}
                    group={reference.group}
                    kind={reference.kind}
                    name={reference.name}
                    namespace={reference.namespace ?? object.getNs()}
                  />
                </div>
              ))
            ) : (
              <div>-</div>
            )}
          </DrawerItem>
          <DrawerItem name="Frontend Per Port TLS" hidden={frontendPerPort.length === 0}>
            {frontendPerPort.map((entry) => (
              <DrawerItem name={entry.port} key={`frontend-port-${entry.port}`} labelsOnly>
                <div>{entry.tls?.validation?.mode ?? "-"}:</div>
                {entry.tls?.validation?.caCertificateRefs.map((reference) => (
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
            ))}
          </DrawerItem>
        </>
      )}

      {object.spec.listeners.length > 0 && (
        <>
          <DrawerTitle>Listeners</DrawerTitle>
          {object.spec.listeners.map((listener) => (
            <div key={listener.name}>
              <div className={styles.title}>
                <Icon small material="list" /> <span>{listener.name}</span>
              </div>
              <DrawerItem name="Listener">{`${listener.protocol}:${listener.port} ${listener.hostname ?? "*"}`}</DrawerItem>
              <DrawerItem name="TLS Mode" hidden={!listener.tls}>
                {listener.tls?.mode ?? "Terminate"}
              </DrawerItem>
              <DrawerItem name="TLS Certs" hidden={!listener.tls?.certificateRefs?.length} labelsOnly>
                {listener.tls?.certificateRefs?.map((certificateRef) => (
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
              <DrawerItemLabels
                name="TLS Options"
                labels={listener.tls?.options ?? {}}
                hidden={!listener.tls?.options}
              />
              <DrawerItem name="Allowed Routes Namespaces From">
                {listener.allowedRoutes?.namespaces?.from ?? "-"}
              </DrawerItem>
              <DrawerItem name="Allowed Routes Selector" hidden={!listener.allowedRoutes?.namespaces?.selector}>
                {formatSelector(listener.allowedRoutes?.namespaces?.selector)}
              </DrawerItem>
              <DrawerItem name="Allowed Route Kinds" hidden={!listener.allowedRoutes?.kinds}>
                {formatGroupKinds(listener.allowedRoutes?.kinds)}
              </DrawerItem>
            </div>
          ))}
        </>
      )}

      <DrawerTitle>Status</DrawerTitle>
      <DrawerItem name="Attached Listener Sets" hidden={!object.status?.attachedListenerSets}>
        {object.status?.attachedListenerSets ?? "-"}
      </DrawerItem>
      {listenerStatuses &&
        listenerStatuses.map((listenerStatus) => (
          <div key={`listener-status-${listenerStatus.name}`}>
            <DrawerItem name={`Listener ${listenerStatus.name} Attached Routes`}>
              {listenerStatus.attachedRoutes}
            </DrawerItem>
            <DrawerItem name={`Listener ${listenerStatus.name} Supported Kinds`}>
              {formatGroupKinds(listenerStatus.supportedKinds)}
            </DrawerItem>
            <DrawerItem name={`Listener ${listenerStatus.name} Conditions`}>
              {listenerStatus.conditions.length
                ? listenerStatus.conditions.map((condition) => formatCondition(condition)).join(", ")
                : "-"}
            </DrawerItem>
          </div>
        ))}
    </div>
  );
});
