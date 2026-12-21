import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { Gateway } from "../../api/k8s";
import { getConditionStatus } from "../../api/k8s/statuses";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "./gateway-page-v1.module.scss";
import { namespaceCell } from "./shared";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

function getClassName(item: Gateway): string {
  return item.spec?.gatewayClassName ?? "-";
}

function getAddresses(item: Gateway): string[] {
  const statusAddresses = item.status?.addresses?.map((address) => address.value).filter(Boolean) as string[];

  if (statusAddresses && statusAddresses.length > 0) {
    return statusAddresses;
  }

  return (item.spec?.addresses?.map((address) => address.value).filter(Boolean) as string[]) ?? [];
}

export const GatewaysPage = observer(() => {
  const store = Gateway.getStore<Gateway>();

  return (
    <KubeObjectListLayout<Gateway, any>
      tableId={`${Gateway.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: Gateway) => item.getName(),
        namespace: (item: Gateway) => item.getNs() ?? "",
        class: (item: Gateway) => getClassName(item),
        addresses: (item: Gateway) => getAddresses(item).join(","),
        programmed: (item: Gateway) => getConditionStatus(item, "Programmed"),
        age: (item: Gateway) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: Gateway) => item.getSearchFields()]}
      renderHeaderTitle={Gateway.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Class", sortBy: "class", className: styles.class },
        { title: "Addresses", sortBy: "addresses", className: styles.addresses },
        { title: "Programmed", sortBy: "programmed", className: styles.programmed },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: Gateway) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <WithTooltip>{getClassName(item)}</WithTooltip>,
        <WithTooltip>{getAddresses(item).join(", ") || "-"}</WithTooltip>,
        <ConditionBadge object={item} type="Programmed" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
