import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { XBackendTrafficPolicy } from "../../api/x-k8s";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "../k8s/common.module.scss";
import { PolicyAncestors } from "../k8s/policy-ancestors";
import { ReferenceLink } from "../k8s/reference-link";
import { SessionPersistenceDetails } from "../k8s/session-persistence";

const {
  Component: { DrawerItem, DrawerTitle, Table, TableCell, TableHead, TableRow },
  Util: { createReactKey },
} = Renderer;

export const XBackendTrafficPolicyDetails = observer(
  (props: Renderer.Component.KubeObjectDetailsProps<XBackendTrafficPolicy>) => {
    const { object } = props;
    const targetRefs = object.spec?.targetRefs ?? [];
    const retryConstraint = object.spec?.retryConstraint;
    const sessionPersistence = object.spec?.sessionPersistence;

    return (
      <div className={styles.details}>
        <DrawerItem name="Accepted">
          <ConditionBadge object={object} type="Accepted" />
        </DrawerItem>

        <DrawerTitle>Target Refs</DrawerTitle>
        {targetRefs.length > 0 ? (
          <Table selectable tableId="xBackendTrafficPolicyTargetRefs" scrollable={false} sortSyncWithUrl={false}>
            <TableHead flat sticky={false}>
              <TableCell>Group</TableCell>
              <TableCell>Kind</TableCell>
              <TableCell>Name</TableCell>
            </TableHead>
            {targetRefs.map((targetRef) => {
              const key = createReactKey(targetRef);

              return (
                <TableRow key={key} nowrap>
                  <TableCell>{targetRef.group || "-"}</TableCell>
                  <TableCell>{targetRef.kind}</TableCell>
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

        {retryConstraint && (
          <>
            <DrawerTitle>Retry Constraint</DrawerTitle>
            {retryConstraint.budget && (
              <>
                <DrawerItem name="Budget Percent">{retryConstraint.budget.percent ?? 20}</DrawerItem>
                <DrawerItem name="Budget Interval">{retryConstraint.budget.interval ?? "10s"}</DrawerItem>
              </>
            )}
            {retryConstraint.minRetryRate && (
              <>
                <DrawerItem name="Min Retry Rate Count">{retryConstraint.minRetryRate.count ?? 10}</DrawerItem>
                <DrawerItem name="Min Retry Rate Interval">{retryConstraint.minRetryRate.interval ?? "1s"}</DrawerItem>
              </>
            )}
          </>
        )}

        {sessionPersistence && (
          <>
            <DrawerTitle>Session Persistence</DrawerTitle>
            <SessionPersistenceDetails sessionPersistence={sessionPersistence} />
          </>
        )}

        <PolicyAncestors object={object} ancestors={object.status?.ancestors ?? []} />
      </div>
    );
  },
);
