import { TLSRoute } from "../../api/k8s/tls-route-v1alpha2";
import { TLSRoutesList } from "./tls-routes-list";

export function TLSRoutesPage() {
  return <TLSRoutesList model={TLSRoute} />;
}
