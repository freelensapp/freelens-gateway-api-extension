import { compareStructural, reaction } from "mobx";

import type { Renderer } from "@freelensapp/extensions";

import type { NamespaceSelection } from "../components/load-lists";

/** The part of a store that `loadSelected` uses. */
export interface LoadableStore {
  readonly api: { readonly isNamespaced: boolean };
  loadAll(params: Renderer.K8sApi.KubeObjectStoreLoadAllParams): Promise<unknown>;
  subscribe(params: Renderer.K8sApi.KubeObjectStoreSubscribeParams): () => void;
}

// The errors reach the page through `store.loadErrors`; the callback only makes
// a load go on past a failed list.
const ignoreLoadFailure = () => {};

// Loads a store and then watches it, until the controller is aborted, which
// aborts the load and ends the watch.
async function loadAndWatch(store: LoadableStore, namespaces: string[], abortController: AbortController) {
  const { signal } = abortController;

  // `loadAll` never rejects. With `onLoadFailure` it loads every list it can
  // and keeps the error of each failed one in `store.loadErrors`; without it,
  // the first failed list fails the whole load and resets the host's store,
  // which the list page of the kind shares.
  await store.loadAll({ namespaces, reqInit: { signal }, onLoadFailure: ignoreLoadFailure });

  // An aborted load resolves too.
  if (signal.aborted) return;

  // A controller of the watch's own: the host aborts it when this store alone
  // stops watching, because its CRD is gone, and the other kinds must go on.
  const watchController = new AbortController();
  signal.addEventListener("abort", () => watchController.abort(), { once: true });
  store.subscribe({ onLoadFailure: ignoreLoadFailure, abortController: watchController });
}

/**
 * Loads the stores with the selected namespaces and watches them, and does so
 * again when the selection changes, as the host's list layout does for its
 * store: the loads and the watches of the previous selection are aborted first.
 * A store of a cluster-scoped kind does not depend on the selection and is
 * loaded once. With all namespaces selected, one that is created or deleted
 * changes nothing: the host then lists and watches a kind cluster-wide.
 *
 * The stores load side by side, so that a new selection clears the
 * `loadErrors` of all of them at once, and none keeps those of the previous one.
 *
 * Each call creates controllers of its own, so an effect that runs again gets new ones.
 * Returns the function that aborts the loads and ends the watches.
 */
export function loadSelected(stores: readonly LoadableStore[], context: NamespaceSelection): () => void {
  const namespaced = stores.filter((store) => store.api.isNamespaced);
  const clusterScoped = stores.filter((store) => !store.api.isNamespaced);

  const clusterController = new AbortController();
  let selectionController = new AbortController();

  for (const store of clusterScoped) void loadAndWatch(store, [], clusterController);

  const stopFollowing = reaction(
    () => (context.hasSelectedAll ? "all" : context.contextNamespaces.slice()),
    () => {
      selectionController.abort();
      selectionController = new AbortController();

      const namespaces = context.contextNamespaces.slice();
      for (const store of namespaced) void loadAndWatch(store, namespaces, selectionController);
    },
    { equals: compareStructural, fireImmediately: true },
  );

  return () => {
    stopFollowing();
    selectionController.abort();
    clusterController.abort();
  };
}

// The loads that `loadShared` has started, with the number of their users.
const sharedLoads = new Map<LoadableStore, { users: number; dispose: () => void }>();

/**
 * Loads and watches a store as `loadSelected` does, once for all its users at a
 * time: the first one starts the load, and the last one that releases it,
 * whichever that is, ends it. For a component that can be mounted many times at
 * once, such as the `Render` of a printer column, which the host mounts once per
 * row of its own list of the kind.
 *
 * Returns the function that releases the load, to be called once.
 */
export function loadShared(store: LoadableStore, context: NamespaceSelection): () => void {
  const load = sharedLoads.get(store) ?? { users: 0, dispose: loadSelected([store], context) };
  sharedLoads.set(store, load);
  load.users += 1;

  return () => {
    load.users -= 1;
    if (load.users > 0) return;

    sharedLoads.delete(store);
    load.dispose();
  };
}
