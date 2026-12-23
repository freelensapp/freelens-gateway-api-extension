// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReferenceCertificates } from "./reference-certificates";

import type { ReferenceLinkProps } from "./reference-link";

type Secret = Renderer.K8sApi.Secret;

const encode = (text: string) => Buffer.from(text, "utf-8").toString("base64");
const pem = (content: string) => `-----BEGIN CERTIFICATE-----\n${content}\n-----END CERTIFICATE-----\n`;

const secret = (data: Record<string, string>) => ({ data }) as unknown as Secret;

const gateway = (id: string) => ({ getId: () => id, getNs: () => "default" }) as unknown as Renderer.K8sApi.KubeObject;

const reference: ReferenceLinkProps = {
  object: gateway("one"),
  group: "",
  kind: "Secret",
  name: "web",
  namespace: "default",
};

const getConfigMap = vi.spyOn(Renderer.K8sApi.configMapApi, "get");
const getSecret = vi.spyOn(Renderer.K8sApi.secretsApi, "get");

/** A request that the test answers. */
function pendingRequest() {
  const { promise, resolve } = Promise.withResolvers<Secret | null>();

  getSecret.mockReturnValueOnce(promise);

  return { resolve: (value: Secret) => act(async () => resolve(value)) };
}

/** Opens or closes the certificates and waits for the requests that are answered already. */
const toggle = () => act(async () => void fireEvent.click(screen.getByRole("button")));

beforeEach(() => {
  getConfigMap.mockReset().mockResolvedValue(null);
  getSecret.mockReset().mockResolvedValue(secret({ "tls.crt": encode(pem("web")) }));
});

afterEach(() => {
  cleanup();
});

describe("ReferenceCertificates", () => {
  it("shows the link, and loads nothing before the certificates are opened", async () => {
    render(<ReferenceCertificates {...reference} />);
    await act(async () => {});

    expect(screen.getByText("web", { selector: "a" })).toBeDefined();
    expect(getSecret).not.toHaveBeenCalled();
  });

  it("loads the one object once they are opened, and again when they are opened again", async () => {
    render(<ReferenceCertificates {...reference} />);
    await toggle();

    expect(getSecret.mock.calls).toEqual([[{ name: "web", namespace: "default" }]]);
    expect(screen.getByTestId("tls.crt-certificate").textContent).toBe(pem("web"));

    await toggle();

    expect(screen.queryByTestId("tls.crt-certificate")).toBeNull();
    expect(getSecret).toHaveBeenCalledTimes(1);

    await toggle();

    expect(getSecret).toHaveBeenCalledTimes(2);
  });

  it("keeps only the values that hold a certificate", async () => {
    getSecret.mockResolvedValue(
      secret({
        "ca.crt": encode(pem("ca")),
        "tls.crt": encode(`${pem("web")}${pem("intermediate")}`),
        "tls.key": encode("the private key"),
        // Not UTF-8, which the component of the host skips.
        "keystore.p12": Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(pem("binary"))]).toString("base64"),
        empty: "",
      }),
    );
    render(<ReferenceCertificates {...reference} />);
    await toggle();

    expect(screen.getAllByTestId(/-certificate$/).map((element) => element.dataset.testid)).toEqual([
      "ca.crt-certificate",
      "tls.crt-certificate",
    ]);
    expect(document.body.textContent).not.toContain("the private key");
  });

  // The stylesheet, which the tests do not compile, hides the text right after a
  // component that shows a certificate.
  it("gives every value a component of its own, followed by the text for an unreadable one", async () => {
    getSecret.mockResolvedValue(secret({ "ca.crt": encode(pem("ca")), "tls.crt": encode(pem("web")) }));
    render(<ReferenceCertificates {...reference} />);
    await toggle();

    for (const key of ["ca.crt", "tls.crt"]) {
      expect(screen.getByTestId(`${key}-certificate`).nextElementSibling?.textContent).toBe(
        `No readable certificate in ${key}`,
      );
    }
  });

  it("says that it is loading", async () => {
    const request = pendingRequest();

    render(<ReferenceCertificates {...reference} />);
    await toggle();

    expect(screen.getByText("Loading...")).toBeDefined();

    await request.resolve(secret({ "tls.crt": encode(pem("web")) }));

    expect(screen.queryByText("Loading...")).toBeNull();
    expect(screen.getByTestId("tls.crt-certificate")).toBeDefined();
  });

  // The host rejects with the `Status` of the API server for a 403, with an
  // error of its own that has only `toString` for any other response, and with
  // the error of `fetch` without a response.
  it.each([
    ["not allowed", { kind: "Status", code: 403, message: 'secrets "web" is forbidden' }, 'secrets "web" is forbidden'],
    ["not found", { toString: (): string => 'secrets "web" not found' }, 'secrets "web" not found'],
    ["not answered", new TypeError("Failed to fetch"), "Failed to fetch"],
  ])("shows the message of a request that is %s, and keeps the link", async (_name, error, message) => {
    getSecret.mockRejectedValue(error);
    render(<ReferenceCertificates {...reference} />);
    await toggle();

    expect(screen.getByText(`Failed to load the Secret: ${message}`)).toBeDefined();
    expect(screen.getByText("web", { selector: "a" })).toBeDefined();
  });

  it.each([
    ["without a certificate", secret({ password: encode("hunter2") })],
    ["without data", secret({})],
    ["with a certificate that is cut off", secret({ "tls.crt": encode("-----BEGIN CERTIFICATE-----\nMIIB") })],
    ["that the host does not return", null],
  ])("says so for a secret %s", async (_name, value) => {
    getSecret.mockResolvedValue(value);
    render(<ReferenceCertificates {...reference} />);
    await toggle();

    expect(screen.getByText("No certificate in the Secret")).toBeDefined();
    expect(document.body.textContent).not.toContain("hunter2");
  });

  it.each<[string, Partial<ReferenceLinkProps>]>([
    ["object", { object: gateway("two") }],
    ["name", { name: "other" }],
    ["namespace", { namespace: "other" }],
  ])("closes for another %s and ignores a late result", async (_name, change) => {
    const late = pendingRequest();
    const { rerender } = render(<ReferenceCertificates {...reference} />);

    await toggle();
    rerender(<ReferenceCertificates {...reference} {...change} />);

    expect(screen.getByRole("button").textContent).toBe("Show");

    getSecret.mockResolvedValueOnce(secret({ "tls.crt": encode(pem("current")) }));
    await toggle();
    await late.resolve(secret({ "tls.crt": encode(pem("late")) }));

    expect(screen.getByTestId("tls.crt-certificate").textContent).toBe(pem("current"));
  });

  it("ignores a result that arrives after they were closed and opened again", async () => {
    const late = pendingRequest();

    render(<ReferenceCertificates {...reference} />);
    await toggle();
    await toggle();
    pendingRequest();
    await toggle();
    await late.resolve(secret({ "tls.crt": encode(pem("late")) }));

    expect(screen.getByText("Loading...")).toBeDefined();
  });

  // The effect runs, is cleaned up and runs again in the same component.
  it("ignores the request of the first run of the effect in StrictMode", async () => {
    const late = pendingRequest();

    render(
      <StrictMode>
        <ReferenceCertificates {...reference} />
      </StrictMode>,
    );
    await toggle();
    await late.resolve(secret({ "tls.crt": encode(pem("late")) }));

    expect(getSecret).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("tls.crt-certificate").textContent).toBe(pem("web"));
  });

  describe("of a ConfigMap", () => {
    const configMap = (data: Record<string, string>, binaryData: Record<string, string> = {}) =>
      ({ data, binaryData }) as unknown as Renderer.K8sApi.ConfigMap;

    it("shows the certificates of its text, with any character, and of its binary data", async () => {
      // A bundle often names each certificate in a comment.
      const text = `# Łódź, 東京, 🔒\n${pem("text")}`;

      getConfigMap.mockResolvedValue(configMap({ "ca.crt": text, note: "ż" }, { "binary.crt": encode(pem("binary")) }));
      render(<ReferenceCertificates {...reference} kind="ConfigMap" />);

      expect(getConfigMap).not.toHaveBeenCalled();

      await toggle();

      expect(getConfigMap.mock.calls).toEqual([[{ name: "web", namespace: "default" }]]);
      expect(getSecret).not.toHaveBeenCalled();
      expect(screen.getByTestId("ca.crt-certificate").textContent).toBe(text);
      expect(screen.getByTestId("binary.crt-certificate").textContent).toBe(pem("binary"));
      expect(screen.queryByTestId("note-certificate")).toBeNull();
    });

    it.each([
      ["without a certificate", configMap({ note: "none" })],
      ["that the host does not return", null],
    ])("says so for one %s", async (_name, value) => {
      getConfigMap.mockResolvedValue(value);
      render(<ReferenceCertificates {...reference} kind="ConfigMap" />);
      await toggle();

      expect(screen.getByText("No certificate in the ConfigMap")).toBeDefined();
    });

    it("shows the message of a request that failed", async () => {
      getConfigMap.mockRejectedValue({ kind: "Status", code: 403, message: "forbidden" });
      render(<ReferenceCertificates {...reference} kind="ConfigMap" />);
      await toggle();

      expect(screen.getByText("Failed to load the ConfigMap: forbidden")).toBeDefined();
    });
  });

  it.each<[string, Partial<ReferenceLinkProps>]>([
    ["another kind of the core group", { kind: "Service" }],
    ["a Secret of another group", { group: "example.com" }],
    ["a kind of another group", { group: "certificates.k8s.io", kind: "ClusterTrustBundle" }],
    // The host would get the list of all secrets for these.
    ["the name .", { name: "." }],
    ["an empty name", { name: "" }],
  ])("shows no certificates for %s", (_name, change) => {
    render(<ReferenceCertificates {...reference} {...change} />);

    expect(screen.queryByRole("button")).toBeNull();
  });
});
