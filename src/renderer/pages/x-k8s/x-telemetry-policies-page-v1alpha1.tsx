import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { getConditionStatus } from "../../api/k8s/statuses";
import { XTelemetryPolicy } from "../../api/x-k8s";
import { formatTargetRefs, getTracingMode } from "../../api/x-k8s/x-telemetry-policy-v1alpha1";
import { ConditionBadge } from "../../components/condition-badge";
import { namespaceCell } from "../k8s/shared";
import styles from "./x-telemetry-policies-page-v1alpha1.module.scss";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

export const XTelemetryPoliciesPage = observer(() => {
  const store = XTelemetryPolicy.getStore<XTelemetryPolicy>();

  return (
    <KubeObjectListLayout<XTelemetryPolicy, any>
      tableId={`${XTelemetryPolicy.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: XTelemetryPolicy) => item.getName(),
        namespace: (item: XTelemetryPolicy) => item.getNs() ?? "",
        targets: (item: XTelemetryPolicy) => formatTargetRefs(item.spec),
        tracingMode: (item: XTelemetryPolicy) => getTracingMode(item.spec),
        accepted: (item: XTelemetryPolicy) => getConditionStatus(item, "Accepted"),
        age: (item: XTelemetryPolicy) => item.getCreationTimestamp(),
      }}
      searchFilters={[
        (item: XTelemetryPolicy) => item.getSearchFields(),
        (item: XTelemetryPolicy) => formatTargetRefs(item.spec),
      ]}
      renderHeaderTitle={XTelemetryPolicy.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Targets", sortBy: "targets", className: styles.targets },
        { title: "Tracing", sortBy: "tracingMode", className: styles.tracingMode },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: XTelemetryPolicy) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <WithTooltip>{formatTargetRefs(item.spec)}</WithTooltip>,
        <WithTooltip>{getTracingMode(item.spec)}</WithTooltip>,
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
