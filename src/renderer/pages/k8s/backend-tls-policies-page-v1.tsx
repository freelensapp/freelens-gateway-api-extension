import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { BackendTLSPolicy } from "../../api/k8s";
import { getConditionStatus } from "../../api/k8s/statuses";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "./backend-tls-policies-page-v1.module.scss";
import { namespaceCell } from "./shared";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

export const BackendTLSPoliciesPage = observer(() => {
  const store = BackendTLSPolicy.getStore<BackendTLSPolicy>();

  return (
    <KubeObjectListLayout<BackendTLSPolicy, any>
      tableId={`${BackendTLSPolicy.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: BackendTLSPolicy) => item.getName(),
        namespace: (item: BackendTLSPolicy) => item.getNs() ?? "",
        accepted: (item: BackendTLSPolicy) => getConditionStatus(item, "Accepted"),
        age: (item: BackendTLSPolicy) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: BackendTLSPolicy) => item.getSearchFields()]}
      renderHeaderTitle={BackendTLSPolicy.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: BackendTLSPolicy) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
