/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { Renderer } from "@freelensapp/extensions";
import { BackendTLSPolicy as BackendTLSPolicy_v1 } from "./api/k8s/backend-tls-policy-v1";
import { BackendTLSPolicy as BackendTLSPolicy_v1alpha3 } from "./api/k8s/backend-tls-policy-v1alpha3";
import { GatewayClass as GatewayClass_v1 } from "./api/k8s/gateway-class-v1";
import { Gateway as Gateway_v1 } from "./api/k8s/gateway-v1";
import { GRPCRoute as GRPCRoute_v1 } from "./api/k8s/grpc-route-v1";
import { HTTPRoute as HTTPRoute_v1 } from "./api/k8s/http-route-v1";
import { ListenerSet as ListenerSet_v1 } from "./api/k8s/listenerset-v1";
import { ReferenceGrant as ReferenceGrant_v1 } from "./api/k8s/reference-grant-v1";
import { ReferenceGrant as ReferenceGrant_v1beta1 } from "./api/k8s/reference-grant-v1beta1";
import { TCPRoute as TCPRoute_v1 } from "./api/k8s/tcp-route-v1";
import { TCPRoute as TCPRoute_v1alpha2 } from "./api/k8s/tcp-route-v1alpha2";
import { TLSRoute as TLSRoute_v1 } from "./api/k8s/tls-route-v1";
import { TLSRoute as TLSRoute_v1alpha2 } from "./api/k8s/tls-route-v1alpha2";
import { TLSRoute as TLSRoute_v1alpha3 } from "./api/k8s/tls-route-v1alpha3";
import { UDPRoute as UDPRoute_v1 } from "./api/k8s/udp-route-v1";
import { UDPRoute as UDPRoute_v1alpha2 } from "./api/k8s/udp-route-v1alpha2";
import { XBackendTrafficPolicy as XBackendTrafficPolicy_v1alpha1 } from "./api/x-k8s/x-backend-traffic-policy-v1alpha1";
import { XTelemetryPolicy as XTelemetryPolicy_v1alpha1 } from "./api/x-k8s/x-telemetry-policy-v1alpha1";
import { XBackend as XBackend_v1alpha1 } from "./api/x-k8s/xbackend-v1alpha1";
import { XMesh as XMesh_v1alpha1 } from "./api/x-k8s/xmesh-v1alpha1";
import { createAvailableVersionPage } from "./components/available-version";
import { customResourceColumns } from "./custom-resource-columns";
import { customResources } from "./custom-resources";
import { BackendTLSPolicyDetails as BackendTLSPolicyDetails_v1 } from "./details/k8s/backend-tls-policy-details-v1";
import { BackendTLSPolicyDetails as BackendTLSPolicyDetails_v1alpha3 } from "./details/k8s/backend-tls-policy-details-v1alpha3";
import { GatewayClassDetails as GatewayClassDetails_v1 } from "./details/k8s/gateway-class-details-v1";
import { GatewayDetails as GatewayDetails_v1 } from "./details/k8s/gateway-details-v1";
import { GRPCRouteDetails as GRPCRouteDetails_v1 } from "./details/k8s/grpc-route-details-v1";
import { HTTPRouteDetails as HTTPRouteDetails_v1 } from "./details/k8s/http-route-details-v1";
import { ListenerSetDetails as ListenerSetDetails_v1 } from "./details/k8s/listener-set-details-v1";
import { ReferenceGrantDetails as ReferenceGrantDetails_v1 } from "./details/k8s/reference-grant-details-v1";
import { ReferenceGrantDetails as ReferenceGrantDetails_v1beta1 } from "./details/k8s/reference-grant-details-v1beta1";
import { TCPRouteDetails as TCPRouteDetails_v1 } from "./details/k8s/tcp-route-details-v1";
import { TCPRouteDetails as TCPRouteDetails_v1alpha2 } from "./details/k8s/tcp-route-details-v1alpha2";
import { TLSRouteDetails as TLSRouteDetails_v1 } from "./details/k8s/tls-route-details-v1";
import { TLSRouteDetails as TLSRouteDetails_v1alpha2 } from "./details/k8s/tls-route-details-v1alpha2";
import { TLSRouteDetails as TLSRouteDetails_v1alpha3 } from "./details/k8s/tls-route-details-v1alpha3";
import { UDPRouteDetails as UDPRouteDetails_v1 } from "./details/k8s/udp-route-details-v1";
import { UDPRouteDetails as UDPRouteDetails_v1alpha2 } from "./details/k8s/udp-route-details-v1alpha2";
import { XBackendTrafficPolicyDetails as XBackendTrafficPolicyDetails_v1alpha1 } from "./details/x-k8s/x-backend-traffic-policy-details-v1alpha1";
import { XTelemetryPolicyDetails as XTelemetryPolicyDetails_v1alpha1 } from "./details/x-k8s/x-telemetry-policy-details-v1alpha1";
import { XBackendDetails as XBackendDetails_v1alpha1 } from "./details/x-k8s/xbackend-details-v1alpha1";
import { XMeshDetails as XMeshDetails_v1alpha1 } from "./details/x-k8s/xmesh-details-v1alpha1";
import { GatewayApiIcon } from "./icons";
import { BackendTLSPoliciesPage as BackendTLSPoliciesPage_v1 } from "./pages/k8s/backend-tls-policies-page-v1";
import { BackendTLSPoliciesPage as BackendTLSPoliciesPage_v1alpha3 } from "./pages/k8s/backend-tls-policies-page-v1alpha3";
import { GatewayClassesPage as GatewayClassesPage_v1 } from "./pages/k8s/gateway-classes-page-v1";
import { GatewaysPage as GatewaysPage_v1 } from "./pages/k8s/gateways-page-v1";
import { GRPCRoutesPage as GRPCRoutesPage_v1 } from "./pages/k8s/grpc-routes-page-v1";
import { HTTPRoutesPage as HTTPRoutesPage_v1 } from "./pages/k8s/http-routes-page-v1";
import { ListenerSetsPage as ListenerSetsPage_v1 } from "./pages/k8s/listener-sets-page-v1";
import { ReferenceGrantsPage as ReferenceGrantsPage_v1 } from "./pages/k8s/reference-grants/reference-grants-page-v1";
import { ReferenceGrantsPage as ReferenceGrantsPage_v1beta1 } from "./pages/k8s/reference-grants/reference-grants-page-v1beta1";
import { TCPRoutesPage as TCPRoutesPage_v1 } from "./pages/k8s/tcp-routes-page-v1";
import { TCPRoutesPage as TCPRoutesPage_v1alpha2 } from "./pages/k8s/tcp-routes-page-v1alpha2";
import { TLSRoutesPage as TLSRoutesPage_v1 } from "./pages/k8s/tls-routes-page-v1";
import { TLSRoutesPage as TLSRoutesPage_v1alpha2 } from "./pages/k8s/tls-routes-page-v1alpha2";
import { TLSRoutesPage as TLSRoutesPage_v1alpha3 } from "./pages/k8s/tls-routes-page-v1alpha3";
import { UDPRoutesPage as UDPRoutesPage_v1 } from "./pages/k8s/udp-routes-page-v1";
import { UDPRoutesPage as UDPRoutesPage_v1alpha2 } from "./pages/k8s/udp-routes-page-v1alpha2";
import { OverviewPage } from "./pages/overview";
import { XBackendTrafficPoliciesPage as XBackendTrafficPoliciesPage_v1alpha1 } from "./pages/x-k8s/x-backend-traffic-policies-page-v1alpha1";
import { XTelemetryPoliciesPage as XTelemetryPoliciesPage_v1alpha1 } from "./pages/x-k8s/x-telemetry-policies-page-v1alpha1";
import { XBackendsPage as XBackendsPage_v1alpha1 } from "./pages/x-k8s/xbackends-page-v1alpha1";
import { XMeshesPage as XMeshesPage_v1alpha1 } from "./pages/x-k8s/xmeshes-page-v1alpha1";
import { resourceMaps } from "./resource-maps";

const GatewayClassesPage = createAvailableVersionPage("Gateway Classes", [
  { kubeObjectClass: GatewayClass_v1, PageComponent: GatewayClassesPage_v1, version: "v1" },
]);

const GatewaysPage = createAvailableVersionPage("Gateways", [
  { kubeObjectClass: Gateway_v1, PageComponent: GatewaysPage_v1, version: "v1" },
]);

const HTTPRoutesPage = createAvailableVersionPage("HTTP Routes", [
  { kubeObjectClass: HTTPRoute_v1, PageComponent: HTTPRoutesPage_v1, version: "v1" },
]);

const GRPCRoutesPage = createAvailableVersionPage("gRPC Routes", [
  { kubeObjectClass: GRPCRoute_v1, PageComponent: GRPCRoutesPage_v1, version: "v1" },
]);

const TCPRoutesPage = createAvailableVersionPage("TCP Routes", [
  { kubeObjectClass: TCPRoute_v1, PageComponent: TCPRoutesPage_v1, version: "v1" },
  { kubeObjectClass: TCPRoute_v1alpha2, PageComponent: TCPRoutesPage_v1alpha2, version: "v1alpha2" },
]);

const TLSRoutesPage = createAvailableVersionPage("TLS Routes", [
  { kubeObjectClass: TLSRoute_v1, PageComponent: TLSRoutesPage_v1, version: "v1" },
  { kubeObjectClass: TLSRoute_v1alpha3, PageComponent: TLSRoutesPage_v1alpha3, version: "v1alpha3" },
  { kubeObjectClass: TLSRoute_v1alpha2, PageComponent: TLSRoutesPage_v1alpha2, version: "v1alpha2" },
]);

const UDPRoutesPage = createAvailableVersionPage("UDP Routes", [
  { kubeObjectClass: UDPRoute_v1, PageComponent: UDPRoutesPage_v1, version: "v1" },
  { kubeObjectClass: UDPRoute_v1alpha2, PageComponent: UDPRoutesPage_v1alpha2, version: "v1alpha2" },
]);

const ReferenceGrantsPage = createAvailableVersionPage("Reference Grants", [
  { kubeObjectClass: ReferenceGrant_v1, PageComponent: ReferenceGrantsPage_v1, version: "v1" },
  { kubeObjectClass: ReferenceGrant_v1beta1, PageComponent: ReferenceGrantsPage_v1beta1, version: "v1beta1" },
]);

const ListenerSetsPage = createAvailableVersionPage("Listener Sets", [
  { kubeObjectClass: ListenerSet_v1, PageComponent: ListenerSetsPage_v1, version: "v1" },
]);

const BackendTLSPoliciesPage = createAvailableVersionPage("Backend TLS Policies", [
  { kubeObjectClass: BackendTLSPolicy_v1, PageComponent: BackendTLSPoliciesPage_v1, version: "v1" },
  { kubeObjectClass: BackendTLSPolicy_v1alpha3, PageComponent: BackendTLSPoliciesPage_v1alpha3, version: "v1alpha3" },
]);

const XBackendTrafficPoliciesPage = createAvailableVersionPage("Backend Traffic Policies", [
  {
    kubeObjectClass: XBackendTrafficPolicy_v1alpha1,
    PageComponent: XBackendTrafficPoliciesPage_v1alpha1,
    version: "v1alpha1",
  },
]);

const XTelemetryPoliciesPage = createAvailableVersionPage("Telemetry Policies", [
  {
    kubeObjectClass: XTelemetryPolicy_v1alpha1,
    PageComponent: XTelemetryPoliciesPage_v1alpha1,
    version: "v1alpha1",
  },
]);

const XBackendsPage = createAvailableVersionPage("Backends", [
  {
    kubeObjectClass: XBackend_v1alpha1,
    PageComponent: XBackendsPage_v1alpha1,
    version: "v1alpha1",
  },
]);

const XMeshesPage = createAvailableVersionPage("Meshes", [
  {
    kubeObjectClass: XMesh_v1alpha1,
    PageComponent: XMeshesPage_v1alpha1,
    version: "v1alpha1",
  },
]);

export default class GatewayApiRenderer extends Renderer.LensExtension {
  async onActivate() {}

  customResources = customResources;

  customResourceColumns = customResourceColumns;

  resourceMaps = resourceMaps;

  kubeObjectDetailItems = [
    Renderer.K8sApi.detailsFor(GatewayClass_v1, { priority: 10, Details: GatewayClassDetails_v1 }),
    Renderer.K8sApi.detailsFor(Gateway_v1, { priority: 10, Details: GatewayDetails_v1 }),
    Renderer.K8sApi.detailsFor(HTTPRoute_v1, { priority: 10, Details: HTTPRouteDetails_v1 }),
    Renderer.K8sApi.detailsFor(GRPCRoute_v1, { priority: 10, Details: GRPCRouteDetails_v1 }),
    Renderer.K8sApi.detailsFor(TCPRoute_v1, { priority: 10, Details: TCPRouteDetails_v1 }),
    Renderer.K8sApi.detailsFor(TCPRoute_v1alpha2, { priority: 10, Details: TCPRouteDetails_v1alpha2 }),
    Renderer.K8sApi.detailsFor(TLSRoute_v1, { priority: 10, Details: TLSRouteDetails_v1 }),
    Renderer.K8sApi.detailsFor(TLSRoute_v1alpha3, { priority: 10, Details: TLSRouteDetails_v1alpha3 }),
    Renderer.K8sApi.detailsFor(TLSRoute_v1alpha2, { priority: 10, Details: TLSRouteDetails_v1alpha2 }),
    Renderer.K8sApi.detailsFor(UDPRoute_v1, { priority: 10, Details: UDPRouteDetails_v1 }),
    Renderer.K8sApi.detailsFor(UDPRoute_v1alpha2, { priority: 10, Details: UDPRouteDetails_v1alpha2 }),
    Renderer.K8sApi.detailsFor(ReferenceGrant_v1, { priority: 10, Details: ReferenceGrantDetails_v1 }),
    Renderer.K8sApi.detailsFor(ReferenceGrant_v1beta1, { priority: 10, Details: ReferenceGrantDetails_v1beta1 }),
    Renderer.K8sApi.detailsFor(ListenerSet_v1, { priority: 10, Details: ListenerSetDetails_v1 }),
    Renderer.K8sApi.detailsFor(BackendTLSPolicy_v1, { priority: 10, Details: BackendTLSPolicyDetails_v1 }),
    Renderer.K8sApi.detailsFor(BackendTLSPolicy_v1alpha3, { priority: 10, Details: BackendTLSPolicyDetails_v1alpha3 }),
    Renderer.K8sApi.detailsFor(XBackendTrafficPolicy_v1alpha1, {
      priority: 10,
      Details: XBackendTrafficPolicyDetails_v1alpha1,
    }),
    Renderer.K8sApi.detailsFor(XTelemetryPolicy_v1alpha1, { priority: 10, Details: XTelemetryPolicyDetails_v1alpha1 }),
    Renderer.K8sApi.detailsFor(XBackend_v1alpha1, { priority: 10, Details: XBackendDetails_v1alpha1 }),
    Renderer.K8sApi.detailsFor(XMesh_v1alpha1, { priority: 10, Details: XMeshDetails_v1alpha1 }),
  ];

  clusterPages = [
    {
      id: "overview",
      components: {
        Page: () => <OverviewPage extension={this} />,
      },
    },
    {
      id: "gatewayclass",
      components: {
        Page: () => <GatewayClassesPage extension={this} />,
      },
    },
    {
      id: "gateway",
      components: {
        Page: () => <GatewaysPage extension={this} />,
      },
    },
    {
      id: "httproute",
      components: {
        Page: () => <HTTPRoutesPage extension={this} />,
      },
    },
    {
      id: "grpcroute",
      components: {
        Page: () => <GRPCRoutesPage extension={this} />,
      },
    },
    {
      id: "tcproute",
      components: {
        Page: () => <TCPRoutesPage extension={this} />,
      },
    },
    {
      id: "tlsroute",
      components: {
        Page: () => <TLSRoutesPage extension={this} />,
      },
    },
    {
      id: "udproute",
      components: {
        Page: () => <UDPRoutesPage extension={this} />,
      },
    },
    {
      id: "referencegrant",
      components: {
        Page: () => <ReferenceGrantsPage extension={this} />,
      },
    },
    {
      id: "listenerset",
      components: {
        Page: () => <ListenerSetsPage extension={this} />,
      },
    },
    {
      id: "backendtlspolicy",
      components: {
        Page: () => <BackendTLSPoliciesPage extension={this} />,
      },
    },
    {
      id: "xbackendtrafficpolicy",
      components: {
        Page: () => <XBackendTrafficPoliciesPage extension={this} />,
      },
    },
    {
      id: "xtelemetrypolicy",
      components: {
        Page: () => <XTelemetryPoliciesPage extension={this} />,
      },
    },
    {
      id: "xbackend",
      components: {
        Page: () => <XBackendsPage extension={this} />,
      },
    },
    {
      id: "xmesh",
      components: {
        Page: () => <XMeshesPage extension={this} />,
      },
    },
  ];

  clusterPageMenus = [
    {
      id: "gateway-api",
      title: "Gateway API",
      components: {
        Icon: GatewayApiIcon,
      },
    },
    {
      id: "overview",
      parentId: "gateway-api",
      title: "Overview",
      target: { pageId: "overview" },
      components: {},
    },
    {
      id: "gatewayclass",
      parentId: "gateway-api",
      title: "Gateway Classes",
      target: { pageId: "gatewayclass" },
      components: {},
    },
    {
      id: "gateway",
      parentId: "gateway-api",
      title: "Gateways",
      target: { pageId: "gateway" },
      components: {},
    },
    {
      id: "httproute",
      parentId: "gateway-api",
      title: "HTTP Routes",
      target: { pageId: "httproute" },
      components: {},
    },
    {
      id: "grpcroute",
      parentId: "gateway-api",
      title: "gRPC Routes",
      target: { pageId: "grpcroute" },
      components: {},
    },
    {
      id: "tcproute",
      parentId: "gateway-api",
      title: "TCP Routes",
      target: { pageId: "tcproute" },
      components: {},
    },
    {
      id: "tlsroute",
      parentId: "gateway-api",
      title: "TLS Routes",
      target: { pageId: "tlsroute" },
      components: {},
    },
    {
      id: "udproute",
      parentId: "gateway-api",
      title: "UDP Routes",
      target: { pageId: "udproute" },
      components: {},
    },
    {
      id: "referencegrant",
      parentId: "gateway-api",
      title: "Reference Grants",
      target: { pageId: "referencegrant" },
      components: {},
    },
    {
      id: "listenerset",
      parentId: "gateway-api",
      title: "Listener Sets",
      target: { pageId: "listenerset" },
      components: {},
    },
    {
      id: "backendtlspolicy",
      parentId: "gateway-api",
      title: "Backend TLS Policies",
      target: { pageId: "backendtlspolicy" },
      components: {},
    },
    {
      id: "xbackendtrafficpolicy",
      parentId: "gateway-api",
      title: "Backend Traffic Policies",
      target: { pageId: "xbackendtrafficpolicy" },
      components: {},
    },
    {
      id: "xtelemetrypolicy",
      parentId: "gateway-api",
      title: "Telemetry Policies",
      target: { pageId: "xtelemetrypolicy" },
      components: {},
    },
    {
      id: "xbackend",
      parentId: "gateway-api",
      title: "Backends",
      target: { pageId: "xbackend" },
      components: {},
    },
    {
      id: "xmesh",
      parentId: "gateway-api",
      title: "Meshes",
      target: { pageId: "xmesh" },
      components: {},
    },
  ];
}
