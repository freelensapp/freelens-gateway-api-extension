import { observer } from "mobx-react";
import { useEffect } from "react";
import { getClusterContext } from "../../components/load-lists";
import { HTTPRouteHostname } from "../../pages/k8s/http-route-hostname";
import { getGatewayStore, getHTTPRouteLinks } from "../../pages/k8s/http-route-links";
import { loadShared } from "../../pages/overview-load";
import styles from "./http-route-hostnames.module.scss";

import type { Common } from "@freelensapp/extensions";

import type { HTTPRoute } from "../../api/k8s";

/**
 * The printer column `Hostnames` of an HTTPRoute, with the links of the list
 * page of the routes, one per line.
 *
 * The scheme of a link comes from the Gateways that the route names, so it
 * loads and watches them while it is mounted. The host mounts it in the details
 * of a route, anew for each object but not for a new version of the same one,
 * and once per row in its own list of the kind, so all of them share one load.
 */
export const HTTPRouteHostnames = observer(({ object }: Common.Types.CustomResourceColumnProps<HTTPRoute>) => {
  const gatewayStore = getGatewayStore();

  useEffect(() => (gatewayStore ? loadShared(gatewayStore, getClusterContext()) : undefined), [gatewayStore]);

  return (
    <div className={styles.hostnames}>
      {getHTTPRouteLinks(object, gatewayStore?.items).map((link) => (
        <div key={link.text}>
          <HTTPRouteHostname link={link} />
        </div>
      ))}
    </div>
  );
});
