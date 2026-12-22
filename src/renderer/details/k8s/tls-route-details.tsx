import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "./common.module.scss";
import { ReferenceLink } from "./reference-link";
import { RouteParentReferences, RouteParentStatuses } from "./route-parents";

import type { TLSRouteObject } from "../../api/k8s/tls-route-v1";

const {
  Component: { DrawerItem, DrawerTitle, Icon, Table, TableCell, TableHead, TableRow },
  Util: { createReactKey },
} = Renderer;

export interface TLSRoutePanelProps {
  object: TLSRouteObject;
}

// The panel of a TLSRoute of any version. The details component of a version
// takes an object of its own model, as `detailsFor` checks, and renders this.
export const TLSRoutePanel = observer(({ object }: TLSRoutePanelProps) => {
  const objectNs = object.getNs();

  const hostnames = object.spec?.hostnames ?? [];
  const rules = object.spec.rules;

  return (
    <div className={styles.details}>
      {hostnames.length > 0 && <DrawerItem name="Hostnames">{hostnames.join(", ") || "*"}</DrawerItem>}
      <DrawerItem name="Accepted">
        <ConditionBadge object={object} type="Accepted" />
      </DrawerItem>

      <RouteParentReferences object={object} spec={object.spec} />

      {rules.length > 0 && (
        <>
          <DrawerTitle>Rules</DrawerTitle>
          {rules.map((rule, index) => {
            // By index: rules without a name and backends are equal, and a key from their content would be too.
            return (
              <div key={`rule-${index}`}>
                <div className={styles.title}>
                  <Icon small material="list" />
                  <span>Rule {index + 1}</span>
                  {rule.name && <span style={{ color: "var(--textColorSecondary)" }}>({rule.name})</span>}
                </div>

                {rule.backendRefs && rule.backendRefs.length > 0 && (
                  <DrawerItem name="Backend References">
                    <Table selectable tableId="backendRefs" scrollable={false} sortSyncWithUrl={false}>
                      <TableHead flat sticky={false}>
                        <TableCell>Reference</TableCell>
                        <TableCell>Port</TableCell>
                        <TableCell>Weight</TableCell>
                      </TableHead>
                      {rule.backendRefs.map((backend) => {
                        const kind = backend.kind ?? "Service";
                        const namespace = backend.namespace || objectNs;
                        const key = createReactKey(backend);

                        return (
                          <TableRow key={key} nowrap>
                            <TableCell>
                              <ReferenceLink
                                object={object}
                                group={backend.group ?? ""}
                                kind={kind}
                                name={backend.name}
                                namespace={namespace}
                              />
                            </TableCell>
                            <TableCell>{backend.port ?? "-"}</TableCell>
                            <TableCell>{backend.weight ?? "-"}</TableCell>
                          </TableRow>
                        );
                      })}
                    </Table>
                  </DrawerItem>
                )}
              </div>
            );
          })}
        </>
      )}

      <RouteParentStatuses object={object} status={object.status} />
    </div>
  );
});
