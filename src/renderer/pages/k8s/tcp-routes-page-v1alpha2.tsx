import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { getConditionStatus } from "../../api/k8s/statuses";
import { TCPRoute } from "../../api/k8s/tcp-route-v1alpha2";
import { ConditionBadge } from "../../components/condition-badge";
import { namespaceCell } from "./shared";
import styles from "./tcp-routes-page-v1alpha2.module.scss";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

export const TCPRoutesPage = observer(() => {
  const store = TCPRoute.getStore<TCPRoute>();

  return (
    <KubeObjectListLayout<TCPRoute, any>
      tableId={`${TCPRoute.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: TCPRoute) => item.getName(),
        namespace: (item: TCPRoute) => item.getNs() ?? "",
        accepted: (item: TCPRoute) => getConditionStatus(item, "Accepted"),
        age: (item: TCPRoute) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: TCPRoute) => item.getSearchFields()]}
      renderHeaderTitle={TCPRoute.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: TCPRoute) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
