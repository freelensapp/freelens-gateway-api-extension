import { TLSRoutePanel } from "./tls-route-details";

import type { Renderer } from "@freelensapp/extensions";

import type { TLSRoute } from "../../api/k8s/tls-route-v1alpha3";

export function TLSRouteDetails({ object }: Renderer.Component.KubeObjectDetailsProps<TLSRoute>) {
  return <TLSRoutePanel object={object} />;
}
