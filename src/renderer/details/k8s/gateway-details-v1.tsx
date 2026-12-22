import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { Gateway } from "../../api/k8s";
import { formatGroupKinds, getBackendClientCertificateRef } from "../../api/k8s/gateway-v1";
import { hasCondition } from "../../api/k8s/statuses";
import { formatSelector } from "../../api/k8s/types";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "./common.module.scss";
import { ListenerDetails } from "./listener-details";
import { ReferenceCertificates } from "./reference-certificates";
import { ReferenceLink } from "./reference-link";

import type { GatewaySpecAddress, GatewayStatusAddress, ListenerStatus } from "../../api/k8s/gateway-v1";

const {
  Component: { DrawerItem, DrawerItemLabels, DrawerTitle, LinkToObject },
  Util: { createReactKey },
} = Renderer;

function formatAddress(address: GatewaySpecAddress | GatewayStatusAddress): string {
  const type = address.type ?? "IPAddress";
  const value = address.value ?? "-";
  const text = `${type}: ${value}`;

  return address.routability ? `${text} (Routability: ${address.routability})` : text;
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
  const clientCertificateRef = getBackendClientCertificateRef(object.spec);
  const frontendValidation = object.spec?.tls?.frontend?.default?.validation;
  const frontendPerPort = object.spec?.tls?.frontend?.perPort ?? [];
  // The addresses the Gateway got; `spec.addresses` are the requested ones.
  const statusAddresses = object.status?.addresses ?? [];
  const listenerStatuses = (object.status?.listeners ?? []) as ListenerStatus[];
  const attachedListenerSets = object.status?.attachedListenerSets ?? 0;

  return (
    <div className={styles.details}>
      <DrawerItem name="Gateway Class">
        <LinkToObject
          object={object}
          objectRef={routeRef(undefined, "GatewayClass", object.spec?.gatewayClassName ?? "")}
        />
      </DrawerItem>
      <DrawerItem name="Accepted">
        <ConditionBadge object={object} type="Accepted" />
      </DrawerItem>
      <DrawerItem name="Programmed">
        <ConditionBadge object={object} type="Programmed" />
      </DrawerItem>
      <DrawerItem name="Addresses Assigned" hidden={!hasCondition(object, "AddressesAssigned")}>
        <ConditionBadge object={object} type="AddressesAssigned" />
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

      {/* The frontend is in `spec.tls` only; until v1.3 each listener has its own. */}
      {(object.spec.tls || clientCertificateRef) && (
        <>
          <DrawerTitle>TLS</DrawerTitle>
          <DrawerItem name="Backend Client Cert" hidden={!clientCertificateRef}>
            {clientCertificateRef && (
              <ReferenceCertificates
                object={object}
                group={clientCertificateRef.group ?? ""}
                kind={clientCertificateRef.kind ?? "Secret"}
                name={clientCertificateRef.name}
                namespace={clientCertificateRef.namespace ?? object.getNs()}
              />
            )}
          </DrawerItem>
          <DrawerItem name="Frontend Validation Mode" hidden={!object.spec.tls}>
            {frontendValidation?.mode ?? "-"}
          </DrawerItem>
          <DrawerItem name="Frontend CA Certs" hidden={!object.spec.tls} labelsOnly>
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
            <ListenerDetails key={listener.name} object={object} listener={listener} />
          ))}
        </>
      )}

      {(attachedListenerSets > 0 || listenerStatuses.length > 0) && (
        <>
          <DrawerTitle>Status</DrawerTitle>
          <DrawerItem name="Attached Listener Sets" hidden={attachedListenerSets === 0}>
            {attachedListenerSets}
          </DrawerItem>
          {listenerStatuses.map((listenerStatus) => (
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
        </>
      )}
    </div>
  );
});
