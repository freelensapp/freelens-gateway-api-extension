import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { getConditionStatus } from "../../api/k8s/statuses";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "./backend-tls-policies-list.module.scss";
import { namespaceCell } from "./shared";

import type { BackendTLSPolicy_v1, BackendTLSPolicy_v1alpha3 } from "../../api/k8s";
import type { BackendTLSPolicyObject } from "../../api/k8s/backend-tls-policy-v1";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

export interface BackendTLSPoliciesListProps {
  /** The model of the version to list. */
  model: typeof BackendTLSPolicy_v1 | typeof BackendTLSPolicy_v1alpha3;
}

// The list page of BackendTLSPolicies of any version.
export const BackendTLSPoliciesList = observer(({ model }: BackendTLSPoliciesListProps) => {
  const store = model.getStore<BackendTLSPolicyObject>();

  return (
    <KubeObjectListLayout<BackendTLSPolicyObject, any>
      tableId={`${model.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: BackendTLSPolicyObject) => item.getName(),
        namespace: (item: BackendTLSPolicyObject) => item.getNs() ?? "",
        accepted: (item: BackendTLSPolicyObject) => getConditionStatus(item, "Accepted"),
        age: (item: BackendTLSPolicyObject) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: BackendTLSPolicyObject) => item.getSearchFields()]}
      renderHeaderTitle={model.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: BackendTLSPolicyObject) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
