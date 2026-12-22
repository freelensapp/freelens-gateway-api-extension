import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { getConditionStatus } from "../../api/k8s/statuses";
import { XBackend } from "../../api/x-k8s";
import { formatBackendEndpoint, formatBackendPort, getBackendPortNumber } from "../../api/x-k8s/xbackend-v1alpha1";
import { ConditionBadge } from "../../components/condition-badge";
import { namespaceCell } from "../k8s/shared";
import styles from "./xbackends-page-v1alpha1.module.scss";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
} = Renderer;

function getProtocol(item: XBackend): string {
  return item.spec?.protocol ?? "-";
}

function getTLSMode(item: XBackend): string {
  return item.spec?.tls?.mode ?? "-";
}

export const XBackendsPage = observer(() => {
  const store = XBackend.getStore<XBackend>();

  return (
    <KubeObjectListLayout<XBackend, any>
      tableId={`${XBackend.crd.plural}Table`}
      className={styles.page}
      store={store}
      sortingCallbacks={{
        name: (item: XBackend) => item.getName(),
        namespace: (item: XBackend) => item.getNs() ?? "",
        type: (item: XBackend) => item.spec?.type ?? "",
        endpoint: (item: XBackend) => formatBackendEndpoint(item.spec),
        port: (item: XBackend) => getBackendPortNumber(item.spec?.port) ?? 0,
        protocol: (item: XBackend) => getProtocol(item),
        tlsMode: (item: XBackend) => getTLSMode(item),
        accepted: (item: XBackend) => getConditionStatus(item, "Accepted"),
        age: (item: XBackend) => item.getCreationTimestamp(),
      }}
      searchFilters={[(item: XBackend) => item.getSearchFields(), (item: XBackend) => formatBackendEndpoint(item.spec)]}
      renderHeaderTitle={XBackend.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        { title: "Namespace", sortBy: "namespace", className: styles.namespace },
        { title: "Type", sortBy: "type", className: styles.type },
        { title: "Endpoint", sortBy: "endpoint", className: styles.endpoint },
        { title: "Port", sortBy: "port", className: styles.port },
        { title: "Protocol", sortBy: "protocol", className: styles.protocol },
        { title: "TLS Mode", sortBy: "tlsMode", className: styles.tlsMode },
        { title: "Accepted", sortBy: "accepted", className: styles.accepted },
        { title: "Age", sortBy: "age", className: styles.age },
      ]}
      renderTableContents={(item: XBackend) => [
        <WithTooltip>{item.getName()}</WithTooltip>,
        namespaceCell(item.getNs()),
        <WithTooltip>{item.spec?.type ?? "-"}</WithTooltip>,
        <WithTooltip>{formatBackendEndpoint(item.spec)}</WithTooltip>,
        <WithTooltip>{formatBackendPort(item.spec?.port)}</WithTooltip>,
        getProtocol(item),
        getTLSMode(item),
        <ConditionBadge object={item} type="Accepted" />,
        <KubeObjectAge object={item} key="age" />,
      ]}
    />
  );
});
