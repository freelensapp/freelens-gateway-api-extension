import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { getConditionStatus } from "../../api/k8s/statuses";
import { UDPRoute } from "../../api/k8s/udp-route-v1alpha2";
import { ConditionBadge } from "../../components/condition-badge";
import { namespaceCell } from "./shared";
import styles from "./udp-routes-page-v1alpha2.module.scss";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

export const UDPRoutesPage = observer(() => {
  const store = UDPRoute.getStore<UDPRoute>();

  return (
    <KubeObjectListLayout<UDPRoute, any>
      tableId={`${UDPRoute.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: UDPRoute) => item.getName(),
        namespace: (item: UDPRoute) => item.getNs() ?? "",
        accepted: (item: UDPRoute) => getConditionStatus(item, "Accepted"),
        age: (item: UDPRoute) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: UDPRoute) => item.getSearchFields()]}
      renderHeaderTitle={UDPRoute.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: UDPRoute) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
