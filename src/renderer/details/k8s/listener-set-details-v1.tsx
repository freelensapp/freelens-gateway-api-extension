import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { ListenerSet } from "../../api/k8s";
import { formatGroupKinds } from "../../api/k8s/gateway-v1";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "./common.module.scss";
import { ListenerDetails } from "./listener-details";
import { ReferenceLink } from "./reference-link";
import { gatewayApiGroup } from "./references";

import type { ListenerEntryStatus } from "../../api/k8s/listenerset-v1";

const {
  Component: { DrawerItem, DrawerTitle, Icon, Table, TableCell, TableHead, TableRow },
} = Renderer;

function formatCondition(condition: { type?: string; status?: string }): string {
  return `${condition.type ?? "Unknown"}: ${condition.status ?? "Unknown"}`;
}

export const ListenerSetDetails = observer((props: Renderer.Component.KubeObjectDetailsProps<ListenerSet>) => {
  const { object } = props;
  const objectNs = object.getNs();
  const parentRef = object.spec.parentRef;
  const listeners = object.spec?.listeners ?? [];
  const statusListeners = (object.status?.listeners ?? []) as ListenerEntryStatus[];

  const parentGroup = parentRef.group ?? gatewayApiGroup;
  const parentKind = parentRef.kind ?? "Gateway";

  return (
    <div className={styles.details}>
      <DrawerItem name="Accepted">
        <ConditionBadge object={object} type="Accepted" />
      </DrawerItem>
      <DrawerItem name="Programmed">
        <ConditionBadge object={object} type="Programmed" />
      </DrawerItem>

      <DrawerTitle>Parent Reference</DrawerTitle>
      <Table selectable tableId="listenerSetParentRef" scrollable={false} sortSyncWithUrl={false}>
        <TableHead flat sticky={false}>
          <TableCell>Group</TableCell>
          <TableCell>Kind</TableCell>
          <TableCell>Name</TableCell>
        </TableHead>
        <TableRow nowrap>
          <TableCell>{parentGroup || "-"}</TableCell>
          <TableCell>{parentKind}</TableCell>
          <TableCell>
            <ReferenceLink
              object={object}
              group={parentGroup}
              kind={parentKind}
              name={parentRef.name}
              namespace={parentRef.namespace ?? objectNs}
            />
          </TableCell>
        </TableRow>
      </Table>

      {listeners.length > 0 && (
        <>
          <DrawerTitle>Listeners</DrawerTitle>
          {listeners.map((listener) => (
            <ListenerDetails key={listener.name} object={object} listener={listener} />
          ))}
        </>
      )}

      {statusListeners.length > 0 && (
        <>
          <DrawerTitle>Status Listeners</DrawerTitle>
          {statusListeners.map((listenerStatus) => (
            <div key={`listener-status-${listenerStatus.name}`}>
              <div className={styles.title}>
                <Icon small material="list" />
                <span>{listenerStatus.name}</span>
              </div>
              <DrawerItem name="Attached Routes">{listenerStatus.attachedRoutes}</DrawerItem>
              <DrawerItem name="Supported Kinds">{formatGroupKinds(listenerStatus.supportedKinds)}</DrawerItem>
              <DrawerItem name="Conditions">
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
