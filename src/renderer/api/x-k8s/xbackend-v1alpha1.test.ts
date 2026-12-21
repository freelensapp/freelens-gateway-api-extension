import { describe, expect, it } from "vitest";
import { getStatusCategory } from "../k8s/statuses";
import { type BackendStatus, formatBackendPort, getBackendAncestors, isBackendAccepted } from "./xbackend-v1alpha1";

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
    expect(isBackendAccepted(status(rejected, accepted))).toBe(true);
    expect(isBackendAccepted(status(rejected))).toBe(false);
    expect(isBackendAccepted(status(undefined))).toBe(false);
    expect(isBackendAccepted(status())).toBe(false);
  });

  it("counts on the Overview by its conditions", () => {
    expect(getStatusCategory({ status: status(accepted) })).toBe("Ready");
    expect(getStatusCategory({ status: status(accepted, rejected) })).toBe("NotReady");
    expect(getStatusCategory({ status: status() })).toBe("Unknown");
  });
});

describe("a status without ancestors and parents", () => {
  it.each([[undefined], [{}]])("has no ancestors and is not accepted: %o", (status) => {
    expect(getBackendAncestors(status)).toEqual([]);
    expect(isBackendAccepted(status)).toBe(false);
    expect(getStatusCategory({ status })).toBe("Unknown");
  });
});

describe("formatBackendPort", () => {
  it("shows the port number", () => {
    expect(formatBackendPort({ port: 443 })).toBe("443");
    expect(formatBackendPort({ name: "", port: 443 })).toBe("443");
  });

  it("adds the port's name", () => {
    expect(formatBackendPort({ name: "https", port: 443 })).toBe("443 (https)");
  });

  it("shows a dash without a port", () => {
    expect(formatBackendPort(undefined)).toBe("-");
  });
});
