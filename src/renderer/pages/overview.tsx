import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { useCallback, useEffect, useState } from "react";
import { GatewayApiEvents } from "../components/gateway-api-events";
import { InfoPage } from "../components/info-page";
import { getLoadErrorMessage, LoadErrors } from "../components/load-errors";
import { getClusterContext, getListCount } from "../components/load-lists";
import { ChartTitle, PieChart } from "../components/pie-chart";
import styles from "./overview.module.scss";
import { getAvailableResource, getKindLoad, kinds, type Resource } from "./overview-kinds";

const {
  Component: { NamespaceSelectFilter, TabLayout },
} = Renderer;

// The errors reach the page through `store.loadErrors`; the callback only makes
// the load go on past a failed list.
const ignoreLoadFailure = () => {};

// The namespaces the Overview loaded its kinds with, and whether the host
// listed a namespaced kind at once for them rather than once per namespace.
interface NamespacesLoad {
  namespaces: string[];
  loadsAll: boolean;
}

export interface OverviewPageProps {
  extension: Renderer.LensExtension;
}

export const OverviewPage = observer(({ extension }: OverviewPageProps) => {
  const [crds, setCrds] = useState<Renderer.K8sApi.CustomResourceDefinition[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [namespacesLoad, setNamespacesLoad] = useState<NamespacesLoad>();

  // A failed load of the CRDs or the namespaces leaves the store empty, as
  // if the cluster had none; their `loadErrors` tell the two apart.
  const crdErrors = Renderer.K8sApi.crdStore.loadErrors.map(getLoadErrorMessage);
  const namespaceErrors = Renderer.K8sApi.namespaceStore.loadErrors.map(getLoadErrorMessage);
  // Without the CRDs, a kind is shown when the host has a store for it.
  const crdsFailed = crdErrors.length > 0;

  const getCrd = useCallback(
    (store: Renderer.K8sApi.KubeObjectStore) => {
      return crds.find((crd) => crd.spec.names.kind === store.api.kind && crd.spec.group === store.api.apiGroup);
    },
    [crds],
  );

  const getChart = useCallback(
    (versions: Resource[]) => {
      const available = getAvailableResource(versions);
      if (!available) return null;
      const { resource, store } = available;
      if (!crdsFailed && !getCrd(store)) return null;

      // Until the kinds are loaded, an error is of a load of another view, such
      // as the list page of the kind, and is taken for the error of one list.
      const listCount = namespacesLoad
        ? getListCount(resource.namespaced, namespacesLoad.namespaces, namespacesLoad.loadsAll)
        : 1;
      const { objects, errors, failed, view } = getKindLoad(store, listCount);
      const navigate = () => void extension.navigate(resource.crd.singular);

      return (
        <div key={resource.crd.plural} className={styles.chartColumn} hidden={view === "hidden"}>
          {view === "chart" ? (
            <PieChart title={resource.crd.title} objects={objects} onTitleClick={navigate} />
          ) : (
            <ChartTitle title={resource.crd.title} count={objects.length} onClick={navigate} />
          )}
          <LoadErrors errors={errors}>{failed ? "Failed to load" : "Partly loaded"}</LoadErrors>
        </div>
      );
    },
    [getCrd, crdsFailed, namespacesLoad, extension],
  );

  useEffect(() => {
    // One controller and one list of watches per run of the effect: React.StrictMode,
    // which Freelens dev renders in, runs it, cleans it up and runs it again on the
    // same instance, and a controller kept across runs would stay aborted.
    const abortController = new AbortController();
    const signal = abortController.signal;
    const watches: (() => void)[] = [];

    (async () => {
      const crdStore = Renderer.K8sApi.crdStore;
      const loadedCrds = (await crdStore.loadAll({ reqInit: { signal } })) || [];
      if (signal.aborted) return;
      setCrds(loadedCrds);

      const namespaceStore = Renderer.K8sApi.namespaceStore;
      await namespaceStore.loadAll({ namespaces: [], reqInit: { signal } });
      if (signal.aborted) return;
      watches.push(namespaceStore.subscribe());

      const namespaces = namespaceStore.items.map((ns) => ns.getName());
      // Decided before the load, as the host decides it when the load starts.
      setNamespacesLoad({ namespaces, loadsAll: getClusterContext().isLoadingAll(namespaces) });

      const stores = kinds.map((versions) => getAvailableResource(versions)?.store);

      // The events are not loaded here: the list layout of the compact events
      // list loads their store with the selected namespaces, and again when
      // they change, and its header needs the errors of that load alone.
      for (const store of stores) {
        if (!store) continue;
        // `loadAll` never rejects. With `onLoadFailure` it loads every list it
        // can and keeps the error of each failed one in `store.loadErrors`;
        // without it, the first failed list fails the whole load and resets
        // the host's store, which the list page of the kind shares.
        await store.loadAll({ namespaces, reqInit: { signal }, onLoadFailure: ignoreLoadFailure });
        if (signal.aborted) return;
        watches.push(store.subscribe());
      }

      if (!signal.aborted) setLoaded(true);
    })();

    return () => {
      abortController.abort();
      watches.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  if (!loaded && crds.length === 0) {
    return <InfoPage message="Loading Gateway API resources..." />;
  }

  return (
    <TabLayout>
      <div className={styles.overviewContent}>
        <header>
          <h5>Gateway API Overview</h5>
          <LoadErrors errors={crdErrors}>Failed to load the custom resource definitions</LoadErrors>
          <LoadErrors errors={namespaceErrors}>Failed to load the namespaces</LoadErrors>
          <NamespaceSelectFilter id="gateway-api-overview-namespace-select-filter-input" />
        </header>

        <div className={styles.overviewStatuses}>
          <div className={styles.statuses}>{kinds.map((versions) => getChart(versions))}</div>
        </div>

        <GatewayApiEvents compact compactLimit={100} />
      </div>
    </TabLayout>
  );
});
