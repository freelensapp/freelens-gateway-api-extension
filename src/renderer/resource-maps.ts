import { getStatusCategory } from "./api/k8s/statuses";

import type { Renderer } from "@freelensapp/extensions";

import type { ListenerSet } from "./api/k8s/listenerset-v1";
import type { GatewayApiStatusCategory } from "./api/k8s/statuses";
import type { BackendRef, CommonRouteSpec, ParentReference } from "./api/k8s/types";

// The types of the prototype of Freelens, which the published package does not have yet.
interface KindRef {
  kind: string;
  apiVersion: string;
}

interface Related {
  ref: KindRef & { name: string; namespace?: string };
  label?: string;
  direction?: "to" | "from";
}

interface ResourceMapRegistration {
  maps: ("workloads" | "network" | "storage")[];
  kinds: (KindRef & {
    shortName?: string;
    lane?: { with: KindRef } | { before: KindRef } | { after: KindRef };
    relate?: (object: any) => Related[];
    statusOf?: (object: any) => { health: "ok" | "warning" | "error" | "unknown"; status?: string };
  })[];
}

type Route = Renderer.K8sApi.KubeObject & {
  spec: CommonRouteSpec & { rules?: { backendRefs?: BackendRef[] }[] };
};

const apiVersion = "gateway.networking.k8s.io/v1";
const gateway: KindRef = { kind: "Gateway", apiVersion };
const httpRoute: KindRef = { kind: "HTTPRoute", apiVersion };
const ingress: KindRef = { kind: "Ingress", apiVersion: "networking.k8s.io/v1" };
const service: KindRef = { kind: "Service", apiVersion: "v1" };

const statuses: Record<GatewayApiStatusCategory, { health: "ok" | "warning" | "error" | "unknown"; status?: string }> =
  {
    Ready: { health: "ok", status: "Ready" },
    NotReady: { health: "error", status: "Not ready" },
    InProgress: { health: "warning", status: "In progress" },
    Unknown: { health: "unknown" },
  };

const statusOf = (object: { status?: unknown }) => statuses[getStatusCategory(object)];

const refOf = (
  object: Renderer.K8sApi.KubeObject,
  { group, kind, name, namespace }: { group: string; kind: string; name: string; namespace?: string },
) => ({
  kind,
  apiVersion: group ? `${group}/v1` : "v1",
  name,
  namespace: namespace ?? object.getNs(),
});

const parentOf = (object: Renderer.K8sApi.KubeObject, parent: ParentReference): Related => ({
  ref: refOf(object, { group: "gateway.networking.k8s.io", kind: "Gateway", ...parent }),
  label: "routes to",
  direction: "from",
});

const relateRoute = (route: Route): Related[] => [
  ...(route.spec.parentRefs ?? []).map((parent) => parentOf(route, parent)),
  ...(route.spec.rules ?? [])
    .flatMap((rule) => rule.backendRefs ?? [])
    .map((backend) => ({ ref: refOf(route, { group: "", kind: "Service", ...backend }), label: "routes to" })),
];

// What Gateway API adds to the resource maps of the host.
export const resourceMaps: ResourceMapRegistration[] = [
  {
    maps: ["network"],
    kinds: [
      { ...gateway, shortName: "GW", lane: { with: ingress }, statusOf },
      {
        kind: "ListenerSet",
        apiVersion,
        lane: { before: httpRoute },
        relate: (listenerSet: ListenerSet) => [parentOf(listenerSet, listenerSet.spec.parentRef)],
        statusOf,
      },
      ...["HTTPRoute", "GRPCRoute", "TLSRoute", "TCPRoute", "UDPRoute"].map((kind) => ({
        kind,
        apiVersion,
        // The protocol: the capitals would give `HTT` for an HTTPRoute.
        shortName: kind.replace("Route", ""),
        lane: { before: service },
        relate: relateRoute,
        statusOf,
      })),
    ],
  },
];
