import { getStatusCategory } from "./api/k8s/statuses";

import type { Renderer } from "@freelensapp/extensions";

import type { Gateway } from "./api/k8s/gateway-v1";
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

interface Expected {
  what: string;
  kinds: KindRef[];
  isInAnyNamespace?: boolean;
}

interface ResourceMapRegistration {
  maps: ("workloads" | "network" | "storage")[];
  kinds: (KindRef & {
    shortName?: string;
    lane?: { with: KindRef } | { before: KindRef } | { after: KindRef };
    relate?: (object: any) => Related[];
    statusOf?: (object: any) => { health: "ok" | "warning" | "error" | "unknown"; status?: string };
    expects?: (object: any) => { before?: Expected; after?: Expected };
  })[];
}

type Route = Renderer.K8sApi.KubeObject & {
  spec: CommonRouteSpec & { rules?: { backendRefs?: BackendRef[]; filters?: { type: string }[] }[] };
};

const apiVersion = "gateway.networking.k8s.io/v1";
const gateway: KindRef = { kind: "Gateway", apiVersion };
const listenerSet: KindRef = { kind: "ListenerSet", apiVersion };
const httpRoute: KindRef = { kind: "HTTPRoute", apiVersion };
const routes: KindRef[] = [
  httpRoute,
  ...["GRPCRoute", "TLSRoute", "TCPRoute", "UDPRoute"].map((kind) => ({ kind, apiVersion })),
];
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

/** Whether something in another namespace may attach, which only the same namespace can by default. */
const isOpen = (allowed: { namespaces?: { from?: string } } | undefined) =>
  ["All", "Selector"].includes(allowed?.namespaces?.from ?? "Same");

const expectsRoute = ({ spec }: Gateway | ListenerSet, kinds: KindRef[], isInAnyNamespace = false) => ({
  after: {
    what: "route",
    kinds,
    isInAnyNamespace: isInAnyNamespace || (spec.listeners ?? []).some(({ allowedRoutes }) => isOpen(allowedRoutes)),
  },
});

// What a route names is on the map or not found, whatever its kind is, so only a route that names nothing is incomplete.
const expectsOfRoute = ({ spec }: Route) => {
  const rules = spec.rules ?? [];
  // A redirect needs no backend, and an extension can answer by itself.
  const isAnswered = rules.some(
    ({ backendRefs, filters }) =>
      backendRefs?.length || filters?.some(({ type }) => type === "RequestRedirect" || type === "ExtensionRef"),
  );

  return {
    ...(spec.parentRefs?.length ? {} : { before: { what: "Gateway", kinds: [gateway, listenerSet] } }),
    ...(isAnswered ? {} : { after: { what: "Service", kinds: [service] } }),
  };
};

// What Gateway API adds to the resource maps of the host.
export const resourceMaps: ResourceMapRegistration[] = [
  {
    maps: ["network"],
    kinds: [
      {
        ...gateway,
        shortName: "GW",
        lane: { with: ingress },
        statusOf,
        expects: (object: Gateway) =>
          expectsRoute(object, [listenerSet, ...routes], isOpen(object.spec.allowedListeners)),
      },
      {
        ...listenerSet,
        lane: { before: httpRoute },
        relate: (object: ListenerSet) => [parentOf(object, object.spec.parentRef)],
        statusOf,
        expects: (object: ListenerSet) => expectsRoute(object, routes),
      },
      ...routes.map(({ kind }) => ({
        kind,
        apiVersion,
        // The protocol: the capitals would give `HTT` for an HTTPRoute.
        shortName: kind.replace("Route", ""),
        lane: { before: service },
        relate: relateRoute,
        statusOf,
        expects: expectsOfRoute,
      })),
    ],
  },
];
