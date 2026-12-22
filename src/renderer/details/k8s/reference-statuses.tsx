import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { formatCondition, type ParentReference } from "../../api/k8s/types";
import styles from "./common.module.scss";
import { ReferenceLink } from "./reference-link";
import { gatewayApiGroup } from "./references";

const {
  Component: { DrawerItem, DrawerTitle, Icon },
} = Renderer;

/** An entry of a status that has one per parent or ancestor and controller. */
export interface ReferenceStatus {
  reference: ParentReference;
  controllerName: string;
  conditions?: Renderer.K8sApi.Condition[];
}

export interface ReferenceStatusesProps {
  object: Renderer.K8sApi.KubeObject;
  title: string;
  /** What an entry refers to, as the name of the item with the link to it. */
  name: "Ancestor" | "Parent";
  statuses: ReferenceStatus[];
}

// The status per parent of a route, or per ancestor of a policy or an XBackend:
// a link to it, the controller that reports it and the conditions. The same
// object can be there more than once, with another controller, section or port,
// so each entry shows all of them.
export const ReferenceStatuses = observer(({ object, title, name, statuses }: ReferenceStatusesProps) => (
  <div className={styles.details}>
    <DrawerTitle>{title}</DrawerTitle>
    {statuses.length > 0 ? (
      statuses.map(({ reference, controllerName, conditions = [] }, index) => {
        const group = reference.group ?? gatewayApiGroup;
        const kind = reference.kind ?? "Gateway";

        return (
          <div key={`status-${index}`}>
            <div className={styles.title}>
              <Icon small material="list" />
              <span>
                {kind} {reference.name}
              </span>
            </div>
            <DrawerItem name="Controller Name">{controllerName}</DrawerItem>
            <DrawerItem name={name}>
              <ReferenceLink
                object={object}
                group={group}
                kind={kind}
                name={reference.name}
                namespace={reference.namespace ?? object.getNs()}
              />
            </DrawerItem>
            <DrawerItem name="Group">{group || "-"}</DrawerItem>
            <DrawerItem name="Namespace" hidden={!reference.namespace}>
              {reference.namespace}
            </DrawerItem>
            <DrawerItem name="Section Name" hidden={!reference.sectionName}>
              {reference.sectionName}
            </DrawerItem>
            <DrawerItem name="Port" hidden={reference.port === undefined}>
              {reference.port}
            </DrawerItem>
            <DrawerItem name="Conditions">{conditions.map(formatCondition).join(", ") || "-"}</DrawerItem>
          </div>
        );
      })
    ) : (
      <DrawerItem name={`${name}s`}>-</DrawerItem>
    )}
  </div>
));
