import { describe, expect, expectTypeOf, test } from "vitest";
import { type GatewaySpec, getBackendClientCertificateRef, type Listener } from "./gateway-v1";

import type { ListenerEntry } from "./listenerset-v1";

const spec: GatewaySpec = { gatewayClassName: "example", listeners: [] };
const clientCertificateRef = { name: "client" };

describe("getBackendClientCertificateRef", () => {
  test("reads the certificate of v1.4 and later", () => {
    expect(getBackendClientCertificateRef({ ...spec, tls: { backend: { clientCertificateRef } } })).toBe(
      clientCertificateRef,
    );
  });

  test("reads the certificate of v1.2 and v1.3", () => {
    expect(getBackendClientCertificateRef({ ...spec, backendTLS: { clientCertificateRef } })).toBe(
      clientCertificateRef,
    );
  });

  test("has none when neither field has one", () => {
    expect(getBackendClientCertificateRef(spec)).toBeUndefined();
    expect(getBackendClientCertificateRef({ ...spec, tls: { backend: {} } })).toBeUndefined();
    expect(getBackendClientCertificateRef({ ...spec, backendTLS: {} })).toBeUndefined();
  });
});

// Checked by the type check: a ListenerSet never had the field.
test("only a listener of a Gateway has the frontend validation of v1.1 to v1.3", () => {
  expectTypeOf<NonNullable<Listener["tls"]>>().toHaveProperty("frontendValidation");
  expectTypeOf<NonNullable<ListenerEntry["tls"]>>().not.toHaveProperty("frontendValidation");
});
