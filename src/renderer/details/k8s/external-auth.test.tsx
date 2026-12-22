// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ExternalAuthDetails } from "./external-auth";

import type { Renderer } from "@freelensapp/extensions";

import type { HTTPExternalAuthFilter } from "../../api/k8s/http-route-v1";

afterEach(() => {
  cleanup();
});

/** The items of the filter, by their names. */
function renderItems(externalAuth: HTTPExternalAuthFilter) {
  const object = { getNs: () => "default" } as unknown as Renderer.K8sApi.KubeObject;

  render(<ExternalAuthDetails object={object} externalAuth={externalAuth} />);

  return Object.fromEntries(
    screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );
}

describe("ExternalAuthDetails", () => {
  it("shows every field of an authorization over HTTP", () => {
    expect(
      renderItems({
        protocol: "HTTP",
        backendRef: { name: "auth", namespace: "security", port: 8080 },
        http: { path: "/check", allowedHeaders: ["X-Tenant", "Cookie"], allowedResponseHeaders: ["X-User", "X-Role"] },
        forwardBody: { maxSize: 4096 },
      }),
    ).toEqual({
      Protocol: "HTTP",
      Backend: "auth",
      Group: "-",
      Kind: "Service",
      Namespace: "security",
      Port: "8080",
      "Path Prefix": "/check",
      "Allowed Headers": "X-Tenant, Cookie",
      "Allowed Response Headers": "X-User, X-Role",
      "Forward Body Max Size": "4096 bytes",
    });
  });

  it("shows an authorization over gRPC, which has no response headers to choose", () => {
    expect(
      renderItems({
        protocol: "GRPC",
        backendRef: { group: "gateway.networking.x-k8s.io", kind: "XBackend", name: "auth" },
        grpc: { allowedHeaders: ["Authorization"] },
      }),
    ).toEqual({
      Protocol: "GRPC",
      Backend: "auth",
      Group: "gateway.networking.x-k8s.io",
      Kind: "XBackend",
      "Allowed Headers": "Authorization",
    });
  });

  it.each([{}, { allowedResponseHeaders: [] }])("shows no response header as None for %j", (http) => {
    expect(renderItems({ protocol: "HTTP", backendRef: { name: "auth", port: 80 }, http })).toMatchObject({
      "Allowed Headers": "-",
      "Allowed Response Headers": "None",
    });
  });

  it("shows an unset size of the forwarded body as 0, its default", () => {
    expect(
      renderItems({ protocol: "GRPC", backendRef: { name: "auth", port: 80 }, grpc: {}, forwardBody: {} }),
    ).toMatchObject({ "Allowed Headers": "-", "Forward Body Max Size": "0 bytes" });
  });
});
