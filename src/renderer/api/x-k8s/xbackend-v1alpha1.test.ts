import { describe, expect, it } from "vitest";
import { getConditionStatus, getStatusCategory } from "../k8s/statuses";
import {
  type BackendStatus,
  formatBackendEndpoint,
  formatBackendPort,
  getBackendAncestors,
  getBackendPortNumber,
} from "./xbackend-v1alpha1";

import type { Renderer } from "@freelensapp/extensions";

const controllerName = "example.net/gateway-controller";
const gatewayRef = { name: "gateway" };

const accepted: Renderer.K8sApi.Condition[] = [{ type: "Accepted", status: "True" }];
const rejected: Renderer.K8sApi.Condition[] = [{ type: "Accepted", status: "False" }];

// A status with one entry per list of conditions, in the shape of each release.
const shapes: [release: string, (...entries: (Renderer.K8sApi.Condition[] | undefined)[]) => BackendStatus][] = [
  [
    "v1.7",
    (...entries) => ({
      ancestors: entries.map((conditions) => ({ controllerName, ancestorRef: gatewayRef, conditions })),
    }),
  ],
  [
    "v1.6",
    (...entries) => ({
      parents: entries.map((conditions) => ({ controllerName, parentRef: gatewayRef, conditions })),
    }),
  ],
];

describe.each(shapes)("the status of %s", (_release, status) => {
  it("has its entries as ancestors", () => {
    expect(getBackendAncestors(status(accepted, undefined))).toEqual([
      { controllerName, ancestorRef: gatewayRef, conditions: accepted },
      { controllerName, ancestorRef: gatewayRef, conditions: undefined },
    ]);
    expect(getBackendAncestors(status())).toEqual([]);
  });

  it("is accepted when any ancestor has accepted the backend", () => {
    expect(getConditionStatus({ status: status(rejected, accepted) }, "Accepted")).toBe("True");
    expect(getConditionStatus({ status: status(undefined, rejected) }, "Accepted")).toBe("False");
    expect(getConditionStatus({ status: status(undefined) }, "Accepted")).toBe("Unknown");
    expect(getConditionStatus({ status: status() }, "Accepted")).toBe("Unknown");
  });

  it("counts on the Overview by its conditions", () => {
    expect(getStatusCategory({ status: status(accepted) })).toBe("Ready");
    expect(getStatusCategory({ status: status(accepted, rejected) })).toBe("NotReady");
    expect(getStatusCategory({ status: status() })).toBe("Unknown");
  });
});

describe("a status without ancestors and parents", () => {
  it.each([[undefined], [{}]])("has no ancestors and is not known to be accepted: %o", (status) => {
    expect(getBackendAncestors(status)).toEqual([]);
    expect(getConditionStatus({ status }, "Accepted")).toBe("Unknown");
    expect(getStatusCategory({ status })).toBe("Unknown");
  });
});

describe("the endpoint of a backend", () => {
  it("is the external hostname", () => {
    expect(
      formatBackendEndpoint({
        type: "ExternalHostname",
        externalHostname: { hostname: "api.example.com" },
        port: { number: 443 },
      }),
    ).toBe("api.example.com");
  });

  it("is the labels of the endpoint selector", () => {
    expect(
      formatBackendEndpoint({
        type: "EndpointSelector",
        endpointSelector: { matchLabels: { app: "web", tier: "backend" } },
        port: { number: 443 },
      }),
    ).toBe("app=web, tier=backend");
  });

  it("is a dash without either", () => {
    expect(formatBackendEndpoint({ type: "ExternalHostname", port: {} })).toBe("-");
    expect(formatBackendEndpoint(undefined)).toBe("-");
  });
});

describe("the port of a backend", () => {
  it("is the number of v1.7", () => {
    expect(getBackendPortNumber({ number: 443 })).toBe(443);
    expect(formatBackendPort({ number: 443 })).toBe("443");
  });

  it("is the port of v1.6, shown with its name when it has one", () => {
    expect(getBackendPortNumber({ port: 443 })).toBe(443);
    expect(formatBackendPort({ port: 443 })).toBe("443");
    expect(formatBackendPort({ name: "", port: 443 })).toBe("443");
    expect(formatBackendPort({ name: "https", port: 443 })).toBe("443 (https)");
  });

  // A v1.7 CRD drops the port of an object written with a v1.6 one, and leaves `{}`.
  it.each([[undefined], [{}]])("is a dash without a number: %o", (port) => {
    expect(getBackendPortNumber(port)).toBeUndefined();
    expect(formatBackendPort(port)).toBe("-");
  });
});
