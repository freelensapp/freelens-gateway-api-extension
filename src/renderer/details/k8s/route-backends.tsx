import { Renderer } from "@freelensapp/extensions";
import { BackendReferenceDetails } from "./backend-reference";
import styles from "./common.module.scss";
import { Filters } from "./filters";

import type { HTTPBackendRef } from "../../api/k8s/http-route-v1";

const {
  Component: { DrawerItem, Icon },
} = Renderer;

export interface RouteBackendsProps {
  object: Renderer.K8sApi.KubeObject;
  /** Those of an HTTPRoute, which those of a GRPCRoute are among by the types of their filters. */
  backendRefs: HTTPBackendRef[];
}

// The backends of a rule, one below the other: per backend, its title, the
// reference, the weight and its filters. They are not a table, as they are
// inside another item, where a group has no room next to other columns. The
// filters are set in, so that they are apart from the next backend and from the
// filters of the rule. A list can have the same backend twice.
export function RouteBackends({ object, backendRefs }: RouteBackendsProps) {
  return (
    <>
      {backendRefs.map((backendRef, index) => (
        <div key={`backend-${index}`}>
          <div className={styles.title}>
            <Icon small material="list" />
            <span>{`Backend ${index + 1}: ${backendRef.name}`}</span>
          </div>
          <BackendReferenceDetails object={object} backendRef={backendRef} />
          <DrawerItem name="Weight">{backendRef.weight ?? 1}</DrawerItem>
          {backendRef.filters && backendRef.filters.length > 0 && (
            <div className={styles.backendFilters}>
              <Filters object={object} filters={backendRef.filters} />
            </div>
          )}
        </div>
      ))}
    </>
  );
}
