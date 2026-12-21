import { Renderer } from "@freelensapp/extensions";
import {
  BackendTLSPolicy as BackendTLSPolicy_v1,
  Gateway as Gateway_v1,
  GatewayClass as GatewayClass_v1,
  GRPCRoute as GRPCRoute_v1,
  HTTPRoute as HTTPRoute_v1,
  ListenerSet as ListenerSet_v1,
  TCPRoute_v1,
  TCPRoute_v1alpha2,
  TLSRoute as TLSRoute_v1,
  UDPRoute_v1,
  UDPRoute_v1alpha2,
} from "../api/k8s";
import {
  XBackend as XBackend_v1alpha1,
  XBackendTrafficPolicy as XBackendTrafficPolicy_v1alpha1,
  XMesh as XMesh_v1alpha1,
} from "../api/x-k8s";
import { getLoadErrorMessage } from "../components/load-errors";
import { hasEveryListFailed } from "../components/load-lists";

type KubeObjectClass = typeof Renderer.K8sApi.LensExtensionKubeObject<any, any, any>;

// Kinds whose status can be summarized, each with its model classes in the
// order the cluster pages prefer them. ReferenceGrant is omitted because it has
// no status subresource.
const kindVersions = [
  [GatewayClass_v1],
  [Gateway_v1],
  [HTTPRoute_v1],
  [GRPCRoute_v1],
  [TCPRoute_v1, TCPRoute_v1alpha2],
  [TLSRoute_v1],
  [UDPRoute_v1, UDPRoute_v1alpha2],
  [ListenerSet_v1],
  [BackendTLSPolicy_v1],
  [XBackendTrafficPolicy_v1alpha1],
  [XBackend_v1alpha1],
  [XMesh_v1alpha1],
];

export type Resource = (typeof kindVersions)[number][number];

// Typed as one array type, so that `getAvailableResource` infers `Resource`
// for any entry rather than failing on a union of array types.
export const kinds: Resource[][] = kindVersions;

// The first version of a kind that has a store. The host has a store for every
// served version, so a kind served in two versions is shown once.
export function getAvailableResource<T extends KubeObjectClass>(versions: readonly T[]) {
  for (const resource of versions) {
    try {
      const store = resource.getStore();
      if (store) return { resource, store };
    } catch (_) {
      // version not served
    }
  }
  return undefined;
}

export interface KindLoad<T> {
  /** The objects of the selected namespaces that could be read. */
  objects: T[];
  /** One message for each list of the last load that failed. */
  errors: string[];
  /**
   * Whether every list of the last load failed. A load in which some list was
   * read, empty or not, failed in part.
   */
  failed: boolean;
  /**
   * What the Overview shows of the kind: nothing for a kind without objects
   * that loaded, the chart, with the errors of a load that failed in part, or
   * the errors alone for a load that read no object, whether every list
   * failed or only some and the others were empty.
   */
  view: "hidden" | "chart" | "errors";
}

// The part of a store that tells what its last load read and what failed.
export interface LoadedStore<T> {
  readonly contextItems: T[];
  readonly loadErrors: readonly Error[];
}

// What the Overview shows of a kind, from its store and the number of lists
// of its last load (`getListCount`). A load with `onLoadFailure` reads every
// list it can, so a failed list leaves the objects of the others in the store,
// and its error in `loadErrors`.
export function getKindLoad<T>(store: LoadedStore<T>, listCount: number): KindLoad<T> {
  const objects = store.contextItems;
  const errors = store.loadErrors.map(getLoadErrorMessage);
  const failed = hasEveryListFailed(errors.length, listCount);

  if (objects.length > 0) return { objects, errors, failed, view: "chart" };
  if (errors.length > 0) return { objects, errors, failed, view: "errors" };
  return { objects, errors, failed, view: "hidden" };
}
