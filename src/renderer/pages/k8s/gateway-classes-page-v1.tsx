import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { GatewayClass } from "../../api/k8s";
import { getConditionStatus } from "../../api/k8s/statuses";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "./gateway-classes-page-v1.module.scss";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

function getControllerName(item: GatewayClass): string {
  return item.spec?.controllerName ?? "";
}

export const GatewayClassesPage = observer(() => {
  const store = GatewayClass.getStore<GatewayClass>();

  return (
    <KubeObjectListLayout<GatewayClass, any>
      tableId={`${GatewayClass.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: GatewayClass) => item.getName(),
        controller: (item: GatewayClass) => getControllerName(item),
        accepted: (item: GatewayClass) => getConditionStatus(item, "Accepted"),
        age: (item: GatewayClass) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: GatewayClass) => item.getSearchFields()]}
      renderHeaderTitle={GatewayClass.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Controller", sortBy: "controller", className: styles.controller },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: GatewayClass) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        <WithTooltip>{getControllerName(item)}</WithTooltip>,
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
