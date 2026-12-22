import { TLSRoute } from "../../api/k8s/tls-route-v1alpha3";
import { TLSRoutesList } from "./tls-routes-list";

export function TLSRoutesPage() {
  return <TLSRoutesList model={TLSRoute} />;
}
