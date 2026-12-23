import { Renderer } from "@freelensapp/extensions";
import { Fragment, useEffect, useState } from "react";
import { getLoadErrorMessage } from "../../components/load-errors";
import styles from "./reference-certificates.module.scss";
import { ReferenceLink, type ReferenceLinkProps } from "./reference-link";

const {
  Component: { DrawerParamToggler, SecretCertificates },
  Util: { createReactKey },
} = Renderer;

/** The values of an object, base64 encoded, as in `Secret.data`. */
type EncodedData = Partial<Record<string, string>>;

interface ObjectName {
  name: string;
  namespace?: string;
}

// The values of a ConfigMap are plain text, while `btoa` takes only characters up
// to U+00FF, so it gets the UTF-8 bytes. `binaryData` is encoded already.
function encodeText(text: string): string {
  return btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(""));
}

async function loadConfigMap(descriptor: ObjectName): Promise<EncodedData | undefined> {
  const configMap = await Renderer.K8sApi.configMapApi.get(descriptor);

  if (!configMap) return undefined;

  const encoded = Object.entries(configMap.data).map(([key, value]) => [key, encodeText(value ?? "")]);

  return { ...Object.fromEntries(encoded), ...configMap.binaryData };
}

// The kinds of the core group that can hold certificates. Each loads the one
// object from the API and not through the host's store, which the host's own
// pages share.
const loaders = new Map<string, (descriptor: ObjectName) => Promise<EncodedData | undefined>>([
  ["Secret", async (descriptor) => (await Renderer.K8sApi.secretsApi.get(descriptor))?.data],
  ["ConfigMap", loadConfigMap],
]);

// The names that an object of these kinds can have. The CRDs accept any text,
// and the host puts it into the URL as it is: "." would get the list of all
// objects, which the host then quotes in its error.
const objectName = /^[a-z0-9]([-a-z0-9.]*[a-z0-9])?$/;

const certificateBlock = /-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/;

// Reads a value as `SecretCertificates` does, which skips one that is not text.
function hasCertificate(value: string | undefined): boolean {
  try {
    const bytes = Uint8Array.from(atob(value ?? ""), (character) => character.charCodeAt(0));

    return certificateBlock.test(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return false;
  }
}

// The values with a certificate. The others, such as the private key next to
// it, are not kept.
function pickCertificates(data: EncodedData = {}): EncodedData {
  return Object.fromEntries(Object.entries(data).filter(([, value]) => hasCertificate(value)));
}

interface CertificatesProps extends ObjectName {
  kind: string;
}

// The certificates of an object, which it loads when it mounts and forgets when
// it unmounts.
function Certificates({ kind, name, namespace }: CertificatesProps) {
  const [result, setResult] = useState<{ data: EncodedData } | { error: string }>();

  useEffect(() => {
    // The request cannot be aborted, so a result that comes after the cleanup is
    // ignored: the content was closed, or shows another object.
    let superseded = false;

    setResult(undefined);

    void (async () => {
      let loaded: { data: EncodedData } | { error: string };

      try {
        loaded = { data: pickCertificates(await loaders.get(kind)?.({ name, namespace })) };
      } catch (error) {
        loaded = { error: getLoadErrorMessage(error) };
      }

      if (!superseded) {
        setResult(loaded);
      }
    })();

    return () => {
      superseded = true;
    };
  }, [kind, name, namespace]);

  if (!result) {
    return <p>Loading...</p>;
  }

  if ("error" in result) {
    return (
      <p>
        Failed to load the {kind}: {result.error}
      </p>
    );
  }

  const entries = Object.entries(result.data);

  if (entries.length === 0) {
    return <p>No certificate in the {kind}</p>;
  }

  // The host's component renders nothing for a value whose certificates do not
  // parse, and does not say so. Each value has its own, followed by a text that
  // the stylesheet hides once the component before it shows a certificate.
  return entries.map(([key, value]) => (
    <Fragment key={key}>
      <SecretCertificates data={{ [key]: value }} />
      <p className={styles.unreadable}>No readable certificate in {key}</p>
    </Fragment>
  ));
}

// A link to the object a reference names and, for a kind that can hold
// certificates, those certificates below it. The object is loaded only once the
// user opens them, as the toggler renders its content only while it is open. The
// key closes it for another object or another reference.
export function ReferenceCertificates(props: ReferenceLinkProps) {
  const { object, group, kind, name, namespace } = props;

  return (
    <div className={styles.reference}>
      <ReferenceLink {...props} />
      {group === "" && loaders.has(kind) && objectName.test(name) && (
        <DrawerParamToggler key={createReactKey([object.getId(), kind, namespace, name])} label="Certificates">
          <div className={styles.certificates}>
            <Certificates kind={kind} name={name} namespace={namespace} />
          </div>
        </DrawerParamToggler>
      )}
    </div>
  );
}
