import { Renderer } from "@freelensapp/extensions";
import { Gateway_v1, GatewayClass_v1, ListenerSet_v1 } from "./api/k8s";
import { XMesh_v1alpha1 } from "./api/x-k8s";

import type { Common } from "@freelensapp/extensions";

const hidden = { hidden: true } as const;

// The printer columns that the details panels of the extension show already.
// The host shows every printer column of a custom resource but `Age` in its
// details, next to the panels, so these would be there twice. The columns that
// no panel shows, such as `Hostnames` of HTTPRoute and GRPCRoute, are not
// named, and the host shows them as before.
export const customResourceColumns: Common.Types.CustomResourceColumnsRegistration[] = [
  Renderer.K8sApi.columnsFor(GatewayClass_v1, {
    columns: { Controller: hidden, Accepted: hidden, Description: hidden },
  }),
  Renderer.K8sApi.columnsFor(Gateway_v1, {
    columns: { Class: hidden, Address: hidden, Programmed: hidden },
  }),
  Renderer.K8sApi.columnsFor(ListenerSet_v1, {
    columns: { Accepted: hidden, Programmed: hidden },
  }),
  Renderer.K8sApi.columnsFor(XMesh_v1alpha1, {
    columns: { Accepted: hidden },
  }),
];
