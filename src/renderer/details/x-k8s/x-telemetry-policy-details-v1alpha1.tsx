import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { formatFraction } from "../../api/k8s/types";
import { XTelemetryPolicy } from "../../api/x-k8s";
import {
  formatAttributeSource,
  getTracingMode,
  type ParentBasedSampling,
  type TracingProvider,
} from "../../api/x-k8s/x-telemetry-policy-v1alpha1";
import { ConditionBadge } from "../../components/condition-badge";
import styles from "../k8s/common.module.scss";
import { PolicyAncestors } from "../k8s/policy-ancestors";
import { ReferenceLink } from "../k8s/reference-link";

const {
  Component: { DrawerItem, DrawerParamToggler, DrawerTitle, Table, TableCell, TableHead, TableRow },
} = Renderer;

interface TracingProviderDetailsProps {
  object: XTelemetryPolicy;
  provider: TracingProvider;
}

function TracingProviderDetails({ object, provider }: TracingProviderDetailsProps) {
  const { backendRef, headers = [] } = provider;
  const group = backendRef.group ?? "";
  const kind = backendRef.kind ?? "Service";

  return (
    <>
      <DrawerTitle>Tracing Provider</DrawerTitle>
      <DrawerItem name="Backend">
        <ReferenceLink
          object={object}
          group={group}
          kind={kind}
          name={backendRef.name}
          namespace={backendRef.namespace ?? object.getNs()}
        />
      </DrawerItem>
      <DrawerItem name="Group">{group || "-"}</DrawerItem>
      <DrawerItem name="Kind">{kind}</DrawerItem>
      <DrawerItem name="Namespace" hidden={!backendRef.namespace}>
        {backendRef.namespace}
      </DrawerItem>
      <DrawerItem name="Port" hidden={backendRef.port === undefined}>
        {backendRef.port}
      </DrawerItem>

      {headers.length > 0 && (
        <>
          <DrawerTitle>Tracing Provider Headers</DrawerTitle>
          {/* A value can be a credential: the toggler renders it only once it is opened. The key has the id of the
              object, so that a value shown for one policy does not leave that of the next one open. */}
          {headers.map((header) => (
            <DrawerItem key={`${object.getId()}/${header.name}`} name={header.name}>
              <DrawerParamToggler label="Value">{header.value}</DrawerParamToggler>
            </DrawerItem>
          ))}
        </>
      )}
    </>
  );
}

function ParentBasedSamplingDetails({ mode = "ImplementationDefault", samplingRate }: ParentBasedSampling) {
  return (
    <>
      <DrawerTitle>Parent Based Sampling</DrawerTitle>
      <DrawerItem name="Parent Based Mode">{mode}</DrawerItem>
      <DrawerItem name="Parent Based Sampling Rate" hidden={mode !== "Enabled"}>
        {formatFraction(samplingRate ?? { numerator: 100 })}
      </DrawerItem>
    </>
  );
}

export const XTelemetryPolicyDetails = observer(
  (props: Renderer.Component.KubeObjectDetailsProps<XTelemetryPolicy>) => {
    const { object } = props;
    const targetRefs = object.spec?.targetRefs ?? [];
    const tracing = object.spec?.tracing;
    const attributes = tracing?.attributes ?? [];

    return (
      <div className={styles.details}>
        <DrawerItem name="Accepted">
          <ConditionBadge object={object} type="Accepted" />
        </DrawerItem>

        <DrawerTitle>Target Refs</DrawerTitle>
        {targetRefs.length > 0 ? (
          <Table selectable tableId="xTelemetryPolicyTargetRefs" scrollable={false} sortSyncWithUrl={false}>
            <TableHead flat sticky={false}>
              <TableCell>Group</TableCell>
              <TableCell>Kind</TableCell>
              <TableCell>Name</TableCell>
            </TableHead>
            {/* The CRD does not reject a target that is listed twice, so the target alone is no unique key. */}
            {targetRefs.map((targetRef, index) => (
              <TableRow key={`target-ref-${index}`} nowrap>
                <TableCell>{targetRef.group || "-"}</TableCell>
                <TableCell>{targetRef.kind}</TableCell>
                <TableCell>
                  <ReferenceLink
                    object={object}
                    group={targetRef.group}
                    kind={targetRef.kind}
                    name={targetRef.name}
                    namespace={object.getNs()}
                  />
                </TableCell>
              </TableRow>
            ))}
          </Table>
        ) : (
          <DrawerItem name="Target Refs">-</DrawerItem>
        )}

        <DrawerTitle>Tracing</DrawerTitle>
        <DrawerItem name="Mode">{getTracingMode(object.spec)}</DrawerItem>
        <DrawerItem name="Sampling Rate" hidden={!tracing?.samplingRate}>
          {tracing?.samplingRate && formatFraction(tracing.samplingRate)}
        </DrawerItem>
        <DrawerItem name="Service Name" hidden={!tracing?.serviceName}>
          {tracing?.serviceName}
        </DrawerItem>
        <DrawerItem name="Span Name" hidden={!tracing?.spanName}>
          {tracing?.spanName}
        </DrawerItem>

        {tracing?.parentBasedSampling && <ParentBasedSamplingDetails {...tracing.parentBasedSampling} />}

        {tracing?.provider && <TracingProviderDetails object={object} provider={tracing.provider} />}

        {attributes.length > 0 && (
          <>
            <DrawerTitle>Tracing Attributes</DrawerTitle>
            {attributes.map((attribute) => (
              <DrawerItem key={attribute.name} name={attribute.name}>
                {formatAttributeSource(attribute)}
              </DrawerItem>
            ))}
          </>
        )}

        <PolicyAncestors object={object} ancestors={object.status?.ancestors ?? []} />
      </div>
    );
  },
);
