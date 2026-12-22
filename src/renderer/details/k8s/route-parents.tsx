import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import styles from "./common.module.scss";
import { ReferenceLink } from "./reference-link";
import { ReferenceStatuses } from "./reference-statuses";
import { gatewayApiGroup } from "./references";

import type { CommonRouteSpec, RouteStatus } from "../../api/k8s/types";

const {
  Component: { DrawerItem, DrawerTitle, Table, TableCell, TableHead, TableRow, WithTooltip },
} = Renderer;

export interface RouteParentReferencesProps {
  object: Renderer.K8sApi.KubeObject;
  spec?: CommonRouteSpec;
}

// The parents that a route of any kind asks for in its spec: the references, and
// the scope of the default Gateways when it is set.
export const RouteParentReferences = observer(({ object, spec }: RouteParentReferencesProps) => {
  const parentRefs = spec?.parentRefs ?? [];

  return (
    <>
      <DrawerTitle>Parent References</DrawerTitle>
      {parentRefs.length > 0 ? (
        <Table selectable tableId="parentRefs" scrollable={false} sortSyncWithUrl={false}>
          <TableHead flat sticky={false}>
            <TableCell>Group</TableCell>
            <TableCell>Kind</TableCell>
            <TableCell>Namespace</TableCell>
            <TableCell>Section Name</TableCell>
            <TableCell className={styles.portCell}>Port</TableCell>
            <TableCell>Name</TableCell>
          </TableHead>
          {parentRefs.map((parentRef, index) => {
            const namespace = parentRef.namespace || object.getNs();
            const group = parentRef.group ?? gatewayApiGroup;
            const kind = parentRef.kind ?? "Gateway";

            // The columns are narrow at the default width of the drawer: a text that is cut off has a tooltip.
            return (
              <TableRow key={`parent-ref-${index}`} nowrap>
                <TableCell>
                  <WithTooltip>{group || "-"}</WithTooltip>
                </TableCell>
                <TableCell>
                  <WithTooltip>{kind}</WithTooltip>
                </TableCell>
                <TableCell>
                  <WithTooltip>{namespace ?? "-"}</WithTooltip>
                </TableCell>
                <TableCell>
                  <WithTooltip>{parentRef.sectionName ?? "-"}</WithTooltip>
                </TableCell>
                <TableCell className={styles.portCell}>{parentRef.port ?? "-"}</TableCell>
                <TableCell>
                  <WithTooltip tooltip={parentRef.name}>
                    <ReferenceLink
                      object={object}
                      group={group}
                      kind={kind}
                      name={parentRef.name}
                      namespace={namespace}
                    />
                  </WithTooltip>
                </TableCell>
              </TableRow>
            );
          })}
        </Table>
      ) : (
        <DrawerItem name="Parent References">-</DrawerItem>
      )}
      <DrawerItem name="Use Default Gateways" hidden={!spec?.useDefaultGateways}>
        {spec?.useDefaultGateways}
      </DrawerItem>
    </>
  );
});

export interface RouteParentStatusesProps {
  object: Renderer.K8sApi.KubeObject;
  status?: RouteStatus;
}

// The parents that a controller has reported a status for. A parent reference
// that no controller knows has none.
export function RouteParentStatuses({ object, status }: RouteParentStatusesProps) {
  const statuses = (status?.parents ?? []).map(({ parentRef, ...parent }) => ({ reference: parentRef, ...parent }));

  return <ReferenceStatuses object={object} title="Parent Status" name="Parent" statuses={statuses} />;
}
