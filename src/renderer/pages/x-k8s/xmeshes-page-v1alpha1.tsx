import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { getConditionStatus } from "../../api/k8s/statuses";
import { XMesh } from "../../api/x-k8s";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "./xmeshes-page-v1alpha1.module.scss";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

function getControllerName(item: XMesh): string {
  return item.spec.controllerName;
}

export const XMeshesPage = observer(() => {
  const store = XMesh.getStore<XMesh>();

  return (
    <KubeObjectListLayout<XMesh, any>
      tableId={`${XMesh.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: XMesh) => item.getName(),
        controller: (item: XMesh) => getControllerName(item),
        accepted: (item: XMesh) => getConditionStatus(item, "Accepted"),
        age: (item: XMesh) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: XMesh) => item.getSearchFields()]}
      renderHeaderTitle={XMesh.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Controller", sortBy: "controller", className: styles.controller },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: XMesh) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        <WithTooltip>{getControllerName(item)}</WithTooltip>,
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
