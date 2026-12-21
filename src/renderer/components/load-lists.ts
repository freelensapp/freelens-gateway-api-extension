import { Renderer } from "@freelensapp/extensions";

type ClusterContext = Renderer.K8sApi.KubeObjectStore["context"];

/** The part of the cluster context that tells which namespaces are selected. */
export type NamespaceSelection = Pick<ClusterContext, "contextNamespaces" | "hasSelectedAll">;

// A store of the extension API, created only for its `context`.
class ClusterContextStore extends Renderer.K8sApi.KubeObjectStore<
  Renderer.K8sApi.CustomResourceDefinition,
  Renderer.K8sApi.CustomResourceDefinitionApi
> {}

let clusterContext: ClusterContext | undefined;

/**
 * The host's context of the cluster frame for namespaced resources: the
 * selected namespaces, and whether they are all of the cluster. Observable.
 *
 * The extension API of 2.2 gives it through the `context` of a store of its own
 * `KubeObjectStore` class only. The stores that `getStore()` returns, and the
 * host's own such as `eventStore`, are the host's internal class, which does
 * not have it, although their type says they do. `namespaceStore` has a
 * deprecated `contextNamespaces`, but neither the accessible namespaces of the
 * cluster settings, with which the host never lists a kind cluster-wide, nor
 * the namespaces the host falls back to when they cannot be listed. So one store
 * is created, the first time, with the API of `crdStore`, and never loaded.
 */
export function getClusterContext(): NamespaceSelection {
  clusterContext ??= new ClusterContextStore(Renderer.K8sApi.crdStore.api).context;

  return clusterContext;
}

/**
 * The number of lists a load of a store with the selected namespaces makes, as
 * the host's `KubeObjectStore.loadItems` decides it: one for a cluster-scoped
 * kind, one for a namespaced kind when every namespace of the cluster is
 * selected, which the host lists at once, cluster-wide, and one per selected
 * namespace otherwise.
 */
export function getListCount(namespaced: boolean, context: NamespaceSelection): number {
  return !namespaced || context.hasSelectedAll ? 1 : context.contextNamespaces.length;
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
