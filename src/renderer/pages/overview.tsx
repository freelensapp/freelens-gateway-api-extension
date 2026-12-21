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
import { loadSelected } from "./overview-load";

const {
  Component: { NamespaceSelectFilter, TabLayout },
} = Renderer;

export interface OverviewPageProps {
  extension: Renderer.LensExtension;
}

export const OverviewPage = observer(({ extension }: OverviewPageProps) => {
  const [crds, setCrds] = useState<Renderer.K8sApi.CustomResourceDefinition[]>([]);
  const [loaded, setLoaded] = useState(false);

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

      // The kinds are loaded with the selected namespaces, here and on their
      // list pages, so the errors of a store are of the lists of those.
      const context = getClusterContext();
      const namespaces = context.contextNamespaces;
      const listCount = getListCount(resource.namespaced, namespaces, context.isLoadingAll(namespaces));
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
    [getCrd, crdsFailed, extension],
  );

  useEffect(() => {
    // One controller and one list of disposers per run of the effect: React.StrictMode,
    // which Freelens dev renders in, runs it, cleans it up and runs it again on the
    // same instance, and a controller kept across runs would stay aborted.
    const abortController = new AbortController();
    const signal = abortController.signal;
    const disposers: (() => void)[] = [];

    (async () => {
      const crdStore = Renderer.K8sApi.crdStore;
      const loadedCrds = (await crdStore.loadAll({ reqInit: { signal } })) || [];
      if (signal.aborted) return;
      setCrds(loadedCrds);

      const namespaceStore = Renderer.K8sApi.namespaceStore;
      await namespaceStore.loadAll({ namespaces: [], reqInit: { signal } });
      if (signal.aborted) return;
      disposers.push(namespaceStore.subscribe());

      // After the namespaces, which are the selected ones when none is chosen.
      // The events are not loaded here: the list layout of the compact events
      // list loads their store with the selected namespaces, and again when
      // they change, and its header needs the errors of that load alone.
      const stores = kinds.flatMap((versions) => getAvailableResource(versions)?.store ?? []);
      disposers.push(loadSelected(stores, getClusterContext()));

      setLoaded(true);
    })();

    return () => {
      abortController.abort();
      disposers.forEach((dispose) => dispose());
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
