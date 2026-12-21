import { Renderer } from "@freelensapp/extensions";

type ClusterContext = Renderer.K8sApi.KubeObjectStore["context"];

// A store of the extension API, created only for its `context`.
class ClusterContextStore extends Renderer.K8sApi.KubeObjectStore<
  Renderer.K8sApi.CustomResourceDefinition,
  Renderer.K8sApi.CustomResourceDefinitionApi
> {}

let clusterContext: ClusterContext | undefined;

/**
 * The host's context of the cluster frame for namespaced resources, which
 * decides whether a load lists a namespaced kind once or once per namespace
 * (`isLoadingAll`). The stores that `getStore()` returns, and the host's own
 * stores such as `eventStore`, are the host's internal class, which does not
 * expose it, although their type says they do; a store of the extension API
 * does, through `context`. One is created for it, the first time, with the API
 * of `crdStore`, and never loaded.
 */
export function getClusterContext(): ClusterContext {
  clusterContext ??= new ClusterContextStore(Renderer.K8sApi.crdStore.api).context;

  return clusterContext;
}

/**
 * The number of lists a load of a store with these namespaces makes, as the
 * host's `KubeObjectStore.loadItems` decides it: one for a cluster-scoped kind,
 * one for a namespaced kind when the load covers every namespace of the
 * cluster (`loadsAll`, from `isLoadingAll` of the cluster context), which the
 * host lists at once, cluster-wide, and one per namespace otherwise.
 */
export function getListCount(namespaced: boolean, namespaces: readonly string[], loadsAll: boolean): number {
  return !namespaced || loadsAll ? 1 : namespaces.length;
}

/**
 * Whether every list of a load failed, from the number of `loadErrors` of the
 * store, which holds one error per list that failed, and the number of lists
 * of the load. A load in which some list was read failed in part, also when
 * that list was empty.
 */
export function hasEveryListFailed(errorCount: number, listCount: number): boolean {
  return errorCount > 0 && errorCount >= listCount;
}
