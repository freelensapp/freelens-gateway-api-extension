import { observable, runInAction } from "mobx";
import { describe, expect, it, vi } from "vitest";
import { getListCount } from "../components/load-lists";
import { getKindLoad } from "./overview-kinds";
import { type LoadableStore, loadSelected, loadShared } from "./overview-load";

import type { Renderer } from "@freelensapp/extensions";

interface FakeObject {
  name: string;
  namespace?: string;
}

const allNamespaces = ["one", "two", "restricted"];

// The cluster context of the host, with a selection a test can change. It has
// more than one namespace and no accessible namespaces configured, so that a
// selection of all of them is loaded cluster-wide.
function createContext(selected: string[], namespaces = allNamespaces) {
  const state = observable({ selected, namespaces });
  const context = {
    get contextNamespaces() {
      return state.selected.length > 0 ? state.selected.slice() : state.namespaces.slice();
    },
    get hasSelectedAll() {
      return context.isLoadingAll(context.contextNamespaces);
    },
    isLoadingAll: (names: string[]) => state.namespaces.every((name) => names.includes(name)),
  };

  return {
    context,
    select: (names: string[]) => runInAction(() => (state.selected = names)),
    createNamespace: (name: string) => runInAction(() => state.namespaces.push(name)),
  };
}

type Context = ReturnType<typeof createContext>["context"];

// A store that loads as `KubeObjectStore` of the host does: one list for a
// cluster-scoped kind or for every namespace, one per namespace otherwise,
// with an error in `loadErrors` for each that fails. A list answers when the
// test lets it, through `answer`. As in the host, `stopWatching` aborts the
// controller given to `subscribe`, and a stopped store starts no new watch.
class FakeStore implements LoadableStore {
  readonly loads: { namespaces: string[]; signal: AbortSignal }[] = [];
  readonly watches: AbortSignal[] = [];
  loadErrors: Error[] = [];
  private items: FakeObject[] = [];
  private pending: (() => void)[] = [];
  private readonly watchingController = new AbortController();

  constructor(
    readonly api: { isNamespaced: boolean },
    private readonly context: Context,
    private readonly objects: FakeObject[],
    // The scopes of the lists the user may not read: a namespace, or "" for
    // the whole cluster.
    private readonly forbidden: string[] = [],
  ) {}

  get contextItems() {
    return this.items.filter(({ namespace }) => !namespace || this.context.contextNamespaces.includes(namespace));
  }

  async loadAll({ namespaces = [], reqInit, onLoadFailure }: Renderer.K8sApi.KubeObjectStoreLoadAllParams) {
    const signal = reqInit?.signal as AbortSignal;
    this.loads.push({ namespaces, signal });
    this.loadErrors = [];

    await new Promise<void>((resolve) => this.pending.push(resolve));
    if (signal.aborted) return;

    const scopes = !this.api.isNamespaced || this.context.isLoadingAll(namespaces) ? [""] : namespaces;
    const items: FakeObject[] = [];
    for (const scope of scopes) {
      if (this.forbidden.includes(scope)) {
        const error = new Error("Failed to load", { cause: { message: `forbidden in "${scope}"` } });
        this.loadErrors.push(error);
        onLoadFailure?.(error);
      } else {
        items.push(...this.objects.filter(({ namespace }) => !scope || namespace === scope));
      }
    }
    this.items = items;
  }

  subscribe({ abortController }: Renderer.K8sApi.KubeObjectStoreSubscribeParams) {
    if (!abortController) throw new Error("A watch without a controller outlives the selection");
    if (abortController.signal.aborted || this.watchingController.signal.aborted) return () => {};
    this.watchingController.signal.addEventListener("abort", () => abortController.abort(), { once: true });
    this.watches.push(abortController.signal);
    return () => abortController.abort();
  }

  // What the host calls when the CRD of the kind is gone.
  stopWatching() {
    this.watchingController.abort();
  }

  async answer() {
    for (const resolve of this.pending.splice(0)) resolve();
    await new Promise((resolve) => setTimeout(resolve));
  }

  get activeWatches() {
    return this.watches.filter((signal) => !signal.aborted).length;
  }

  // What the Overview shows of the kind.
  get kindLoad() {
    return getKindLoad(this, getListCount(this.api.isNamespaced, this.context));
  }
}

const route = { name: "route", namespace: "one" };

describe("loadSelected", () => {
  it("loads a namespaced kind with the selected namespaces, and watches it once it is loaded", async () => {
    const { context } = createContext(["one"]);
    const store = new FakeStore({ isNamespaced: true }, context, [route]);

    const dispose = loadSelected([store], context);

    expect(store.loads.map(({ namespaces }) => namespaces)).toEqual([["one"]]);
    expect(store.activeWatches).toBe(0);

    await store.answer();

    expect(store.contextItems).toEqual([route]);
    expect(store.activeWatches).toBe(1);

    dispose();
  });

  it("loads again when the selection changes, and ends the watch of the previous one", async () => {
    const { context, select } = createContext(["one"]);
    const store = new FakeStore({ isNamespaced: true }, context, [route]);
    const dispose = loadSelected([store], context);
    await store.answer();

    select(["one", "two"]);

    expect(store.loads.map(({ namespaces }) => namespaces)).toEqual([["one"], ["one", "two"]]);
    expect(store.activeWatches).toBe(0);

    await store.answer();

    expect(store.activeWatches).toBe(1);

    dispose();
  });

  it("aborts a load that a new selection replaces, and does not watch for it", async () => {
    const { context, select } = createContext(["one"]);
    const store = new FakeStore({ isNamespaced: true }, context, [route]);
    const dispose = loadSelected([store], context);

    select(["two"]);

    expect(store.loads.map(({ signal }) => signal.aborted)).toEqual([true, false]);

    await store.answer();

    expect(store.watches).toHaveLength(1);
    expect(store.activeWatches).toBe(1);

    dispose();
  });

  it("does not load again for the same selection", () => {
    const { context, select } = createContext(["one"]);
    const store = new FakeStore({ isNamespaced: true }, context, []);
    const dispose = loadSelected([store], context);

    select(["one"]);

    expect(store.loads).toHaveLength(1);

    dispose();
  });

  it("does not load again for a namespace created while all are selected", () => {
    const { context, createNamespace } = createContext([]);
    const store = new FakeStore({ isNamespaced: true }, context, []);
    const dispose = loadSelected([store], context);

    createNamespace("new");

    expect(store.loads.map(({ namespaces }) => namespaces)).toEqual([allNamespaces]);

    dispose();
  });

  it("loads a cluster-scoped kind once, whatever the selection", async () => {
    const { context, select } = createContext(["one"]);
    const store = new FakeStore({ isNamespaced: false }, context, [{ name: "class" }]);
    const dispose = loadSelected([store], context);
    await store.answer();

    select(["two"]);

    expect(store.loads).toHaveLength(1);
    expect(store.activeWatches).toBe(1);

    dispose();

    expect(store.activeWatches).toBe(0);
  });

  it("aborts the loads, ends the watches and stops following the selection when disposed", async () => {
    const { context, select } = createContext(["one"]);
    const loaded = new FakeStore({ isNamespaced: true }, context, []);
    const loading = new FakeStore({ isNamespaced: true }, context, []);
    const dispose = loadSelected([loaded, loading], context);
    await loaded.answer();

    dispose();
    await loading.answer();
    select(["two"]);

    expect(loaded.activeWatches).toBe(0);
    expect(loading.loads.map(({ signal }) => signal.aborted)).toEqual([true]);
    expect(loading.watches).toHaveLength(0);
    expect(loaded.loads).toHaveLength(1);
  });

  it("keeps the loads and the watches of the other kinds when the host stops the store of one", async () => {
    const { context, select } = createContext(["one"]);
    const createStore = () => new FakeStore({ isNamespaced: true }, context, []);
    const [stopped, watching, loading] = [createStore(), createStore(), createStore()];
    const dispose = loadSelected([stopped, watching, loading], context);
    await stopped.answer();
    await watching.answer();

    stopped.stopWatching();

    expect(stopped.activeWatches).toBe(0);
    expect(watching.activeWatches).toBe(1);
    expect(loading.loads.map(({ signal }) => signal.aborted)).toEqual([false]);

    await loading.answer();

    expect(loading.activeWatches).toBe(1);

    select(["two"]);

    for (const store of [watching, loading]) {
      expect(store.activeWatches).toBe(0);
      expect(store.loads.map(({ namespaces }) => namespaces)).toEqual([["one"], ["two"]]);
      expect(store.loads.map(({ signal }) => signal.aborted)).toEqual([true, false]);

      await store.answer();

      expect(store.activeWatches).toBe(1);
    }

    dispose();

    expect(watching.activeWatches).toBe(0);
    expect(loading.activeWatches).toBe(0);
  });

  it("loads with controllers of its own when it runs again, as React.StrictMode runs an effect", async () => {
    const { context } = createContext(["one"]);
    const store = new FakeStore({ isNamespaced: true }, context, [route]);

    loadSelected([store], context)();
    const dispose = loadSelected([store], context);
    await store.answer();

    expect(store.loads.map(({ signal }) => signal.aborted)).toEqual([true, false]);
    expect(store.activeWatches).toBe(1);

    dispose();
  });

  it("goes on past a failed list, and loads every kind side by side", () => {
    const { context } = createContext(["one"]);
    const stores = [true, true, false].map((isNamespaced) => new FakeStore({ isNamespaced }, context, []));
    const loadAll = stores.map((store) => vi.spyOn(store, "loadAll"));

    const dispose = loadSelected(stores, context);

    for (const spy of loadAll) {
      expect(spy).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ onLoadFailure: expect.any(Function) }));
    }

    dispose();
  });
});

describe("loadShared", () => {
  it("loads a store once for all its users, until the last one releases it", async () => {
    const { context, select } = createContext(["one"]);
    const store = new FakeStore({ isNamespaced: true }, context, [route]);

    const releaseFirst = loadShared(store, context);
    const releaseSecond = loadShared(store, context);
    await store.answer();

    expect(store.loads).toHaveLength(1);
    expect(store.activeWatches).toBe(1);

    releaseFirst();

    expect(store.activeWatches).toBe(1);

    releaseSecond();
    select(["two"]);

    expect(store.activeWatches).toBe(0);
    expect(store.loads).toHaveLength(1);
  });

  it("loads again for a user that comes after the last one has released it", async () => {
    const { context } = createContext(["one"]);
    const store = new FakeStore({ isNamespaced: true }, context, [route]);

    loadShared(store, context)();
    const release = loadShared(store, context);
    await store.answer();

    expect(store.loads.map(({ signal }) => signal.aborted)).toEqual([true, false]);
    expect(store.activeWatches).toBe(1);

    release();
  });
});

describe("what a kind shows for the selected namespaces", () => {
  // The user may read the kind in every namespace but `restricted`, and may
  // not list it cluster-wide.
  const forbidden = ["", "restricted"];

  async function load(isNamespaced: boolean, selected: string[], objects: FakeObject[], notAllowed = forbidden) {
    const { context, select } = createContext(selected);
    const store = new FakeStore({ isNamespaced }, context, objects, notAllowed);
    loadSelected([store], context);
    await store.answer();
    return { store, select };
  }

  it("is shown without a warning when every selected namespace could be read", async () => {
    const { store } = await load(true, ["one"], [route]);

    expect(store.kindLoad).toEqual({ objects: [route], errors: [], failed: false, hidden: false });
  });

  it("is shown as a partial load, with the error of the namespace that could not be read", async () => {
    const { store } = await load(true, ["one", "restricted"], [route]);

    expect(store.kindLoad).toEqual({
      objects: [route],
      errors: ['Failed to load: forbidden in "restricted"'],
      failed: false,
      hidden: false,
    });
  });

  it("is a failed load when no selected namespace could be read", async () => {
    const { store } = await load(true, ["one", "restricted"], [route], ["", "one", "restricted"]);

    expect(store.kindLoad).toMatchObject({ objects: [], failed: true, hidden: false });
    expect(store.kindLoad.errors).toHaveLength(2);
  });

  it("is a failed load for a cluster-scoped kind the user may not list, whatever the selection", async () => {
    const { store } = await load(false, ["one", "two"], [{ name: "mesh" }]);

    expect(store.kindLoad).toMatchObject({ objects: [], failed: true, hidden: false });
  });

  it("follows the selection from a failed load to one without errors", async () => {
    const { store, select } = await load(true, ["restricted"], [route]);
    expect(store.kindLoad).toMatchObject({ failed: true, hidden: false });

    select(["one"]);
    // The errors of the previous selection are gone as soon as it changes.
    expect(store.kindLoad.errors).toEqual([]);
    await store.answer();

    expect(store.kindLoad).toEqual({ objects: [route], errors: [], failed: false, hidden: false });
  });
});
