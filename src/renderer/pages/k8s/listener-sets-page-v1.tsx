import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { ListenerSet } from "../../api/k8s";
import { getConditionStatus } from "../../api/k8s/statuses";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "./listener-sets-page-v1.module.scss";
import { namespaceCell } from "./shared";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

export const ListenerSetsPage = observer(() => {
  const store = ListenerSet.getStore<ListenerSet>();

  return (
    <KubeObjectListLayout<ListenerSet, any>
      tableId={`${ListenerSet.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: ListenerSet) => item.getName(),
        namespace: (item: ListenerSet) => item.getNs() ?? "",
        accepted: (item: ListenerSet) => getConditionStatus(item, "Accepted"),
        programmed: (item: ListenerSet) => getConditionStatus(item, "Programmed"),
        age: (item: ListenerSet) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: ListenerSet) => item.getSearchFields()]}
      renderHeaderTitle={ListenerSet.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Programmed", sortBy: "programmed", className: styles.programmed },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: ListenerSet) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <ConditionBadge object={item} type="Accepted" />,
        <ConditionBadge object={item} type="Programmed" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
