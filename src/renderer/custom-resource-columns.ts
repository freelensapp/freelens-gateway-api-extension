import { Renderer } from "@freelensapp/extensions";
import { Gateway_v1, GatewayClass_v1, HTTPRoute_v1, ListenerSet_v1 } from "./api/k8s";
import { XMesh_v1alpha1 } from "./api/x-k8s";
import { HTTPRouteHostnames } from "./details/k8s/http-route-hostnames";

import type { Common } from "@freelensapp/extensions";

const hidden = { hidden: true } as const;

// The printer columns that the details panels of the extension show already.
// The host shows every printer column of a custom resource but `Age` in its
// details, next to the panels, so these would be there twice. `Hostnames` of
// HTTPRoute, which no panel shows, is rendered with the links of the list page.
// A column that is not named the host shows as before, such as `Hostnames` of
// GRPCRoute: a gRPC endpoint is not a page to open.
export const customResourceColumns: Common.Types.CustomResourceColumnsRegistration[] = [
  Renderer.K8sApi.columnsFor(GatewayClass_v1, {
    columns: { Controller: hidden, Accepted: hidden, Description: hidden },
  }),
  Renderer.K8sApi.columnsFor(Gateway_v1, {
    columns: { Class: hidden, Address: hidden, Programmed: hidden },
  }),
  Renderer.K8sApi.columnsFor(HTTPRoute_v1, {
    columns: { Hostnames: { Render: HTTPRouteHostnames } },
  }),
  Renderer.K8sApi.columnsFor(ListenerSet_v1, {
    columns: { Accepted: hidden, Programmed: hidden },
  }),
  Renderer.K8sApi.columnsFor(XMesh_v1alpha1, {
    columns: { Accepted: hidden },
  }),
];
