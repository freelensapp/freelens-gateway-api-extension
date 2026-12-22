import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { getConditionStatus } from "../../api/k8s/statuses";
import { XBackendTrafficPolicy } from "../../api/x-k8s";
import { ConditionBadge } from "../../components/condition-badge";
import { namespaceCell } from "../k8s/shared";
import styles from "./x-backend-traffic-policies-page-v1alpha1.module.scss";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

export const XBackendTrafficPoliciesPage = observer(() => {
  const store = XBackendTrafficPolicy.getStore<XBackendTrafficPolicy>();

  return (
    <KubeObjectListLayout<XBackendTrafficPolicy, any>
      tableId={`${XBackendTrafficPolicy.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: XBackendTrafficPolicy) => item.getName(),
        namespace: (item: XBackendTrafficPolicy) => item.getNs() ?? "",
        accepted: (item: XBackendTrafficPolicy) => getConditionStatus(item, "Accepted"),
        age: (item: XBackendTrafficPolicy) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: XBackendTrafficPolicy) => item.getSearchFields()]}
      renderHeaderTitle={XBackendTrafficPolicy.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: XBackendTrafficPolicy) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
