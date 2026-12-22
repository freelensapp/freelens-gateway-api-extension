import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { getConditionStatus } from "../../api/k8s/statuses";
import { ConditionBadge } from "../../components/condition-badge";
import { namespaceCell } from "./shared";
import styles from "./tls-routes-list.module.scss";

import type { TLSRoute_v1, TLSRoute_v1alpha2, TLSRoute_v1alpha3 } from "../../api/k8s";
import type { TLSRouteObject } from "../../api/k8s/tls-route-v1";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

function getHostnames(item: TLSRouteObject): string[] {
  return item.spec?.hostnames ?? [];
}

export interface TLSRoutesListProps {
  /** The model of the version to list. */
  model: typeof TLSRoute_v1 | typeof TLSRoute_v1alpha3 | typeof TLSRoute_v1alpha2;
}

// The list page of TLSRoutes of any version.
export const TLSRoutesList = observer(({ model }: TLSRoutesListProps) => {
  const store = model.getStore<TLSRouteObject>();

  return (
    <KubeObjectListLayout<TLSRouteObject, any>
      tableId={`${model.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: TLSRouteObject) => item.getName(),
        namespace: (item: TLSRouteObject) => item.getNs() ?? "",
        hostnames: (item: TLSRouteObject) => getHostnames(item).join(","),
        accepted: (item: TLSRouteObject) => getConditionStatus(item, "Accepted"),
        age: (item: TLSRouteObject) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: TLSRouteObject) => item.getSearchFields(), (item: TLSRouteObject) => getHostnames(item)]}
      renderHeaderTitle={model.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Hostnames", sortBy: "hostnames", className: styles.hostnames },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: TLSRouteObject) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <WithTooltip>{getHostnames(item).join(", ") || "*"}</WithTooltip>,
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
