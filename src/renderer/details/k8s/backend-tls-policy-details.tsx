import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { ConditionBadge } from "../../components/condition-badge";
import { BackendTLSValidation } from "./backend-tls-validation";
import styles from "./common.module.scss";
import { PolicyAncestors } from "./policy-ancestors";
import { ReferenceLink } from "./reference-link";

import type { BackendTLSPolicyObject } from "../../api/k8s/backend-tls-policy-v1";

const {
  Component: { DrawerItem, DrawerItemLabels, DrawerTitle, Table, TableCell, TableHead, TableRow },
  Util: { createReactKey },
} = Renderer;

export interface BackendTLSPolicyPanelProps {
  object: BackendTLSPolicyObject;
}

// The panel of a BackendTLSPolicy of any version. The details component of a
// version takes an object of its own model, as `detailsFor` checks, and renders
// this.
export const BackendTLSPolicyPanel = observer(({ object }: BackendTLSPolicyPanelProps) => {
  const targetRefs = object.spec.targetRefs;

  return (
    <div className={styles.details}>
      <DrawerItem name="Accepted">
        <ConditionBadge object={object} type="Accepted" />
      </DrawerItem>
      <DrawerItemLabels name="Options" labels={object.spec.options ?? {}} hidden={!object.spec.options} />

      <DrawerTitle>Target Refs</DrawerTitle>
      {targetRefs.length > 0 ? (
        <Table selectable tableId="backendTLSPolicyTargetRefs" scrollable={false} sortSyncWithUrl={false}>
          <TableHead flat sticky={false}>
            <TableCell>Group</TableCell>
            <TableCell>Kind</TableCell>
            <TableCell>Section Name</TableCell>
            <TableCell>Name</TableCell>
          </TableHead>
          {targetRefs.map((targetRef) => {
            const key = createReactKey(targetRef);

            return (
              <TableRow key={key} nowrap>
                <TableCell>{targetRef.group || "-"}</TableCell>
                <TableCell>{targetRef.kind}</TableCell>
                <TableCell>{targetRef.sectionName ?? "-"}</TableCell>
                <TableCell>
                  <ReferenceLink
                    object={object}
                    group={targetRef.group}
                    kind={targetRef.kind}
                    name={targetRef.name}
                    namespace={object.getNs()}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </Table>
      ) : (
        <DrawerItem name="Target Refs">-</DrawerItem>
      )}

      <BackendTLSValidation object={object} validation={object.spec?.validation} />

      <PolicyAncestors object={object} ancestors={object.status?.ancestors ?? []} />
    </div>
  );
});
