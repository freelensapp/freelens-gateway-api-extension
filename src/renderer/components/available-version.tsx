import { Common, Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import styles from "./available-version.module.scss";

export interface AvailableVersionPageProps {
  extension: Renderer.LensExtension;
}

/**
 * Configuration for a single API version variant.
 */
interface VersionVariant<T extends AvailableVersionPageProps> {
  kubeObjectClass: typeof Renderer.K8sApi.LensExtensionKubeObject<any, any, any>;
  PageComponent: React.ComponentType<T>;
  version: string;
}

/**
 * Creates a page component that automatically selects the correct API version based on cluster availability.
 *
 * Tries versions in order and renders the first available one.
 * Shows a message when the cluster serves none of them. The host has no store for a version either way, so the page
 * cannot tell a CRD that is not installed from one that serves only versions the extension does not support.
 *
 * The component is an observer: `getStore()` reads the host's observable API registry, so the page renders again
 * when the host registers an API after the page was first rendered, as it does for a page opened while the cluster
 * frame is still loading its CRDs.
 *
 * @param resourceName - Human-readable resource name (e.g., "OCI Repositories")
 * @param variants - Array of version variants, ordered by preference
 * @returns A page component that auto-detects a valid API version if present
 *
 * @example
 * ```tsx
 * createAvailableVersionPage(
 *   "Gateways",
 *   [
 *     { kubeObjectClass: GatewayV1, PageComponent: GatewaysPageV1, version: "v1" },
 *     { kubeObjectClass: GatewayV1alpha2, PageComponent: GatewaysPageV1alpha2, version: "v1alpha2" },
 *   ]
 * );
 * ```
 */
export function createAvailableVersionPage<T extends AvailableVersionPageProps>(
  resourceName: string,
  variants: VersionVariant<T>[],
): React.ComponentType<T> {
  return observer((props: T) => {
    for (const variant of variants) {
      try {
        const store = variant.kubeObjectClass.getStore();
        if (store) {
          Common.logger.debug(
            `[@freelensapp/gateway-api-extension]: Rendering ${resourceName} page with API version ${variant.version}`,
          );
          return <variant.PageComponent {...props} />;
        }
      } catch (error) {
        Common.logger.debug(
          `[@freelensapp/gateway-api-extension]: API version ${variant.version} not available for ${resourceName}: ${error}`,
        );
      }
    }

    // No version available: the CRD is not installed, or serves only other versions
    const triedVersions = variants.map((v) => v.version).join(", ");
    Common.logger.info(
      `[@freelensapp/gateway-api-extension]: The cluster serves no supported version of ${resourceName} (tried versions: ${triedVersions})`,
    );

    return (
      <div className={styles.unavailablePage}>
        <div className={styles.unavailableContent}>
          <h3 className={styles.unavailableTitle}>{resourceName} Not Available</h3>
          <p className={styles.unavailableMessage}>
            This cluster does not serve <strong>{resourceName}</strong> in an API version that the extension supports.
            The CRDs are not installed, or they serve only other versions.
          </p>
          <p className={styles.unavailableDetails}>
            Tried API versions: <code>{triedVersions}</code>
          </p>
        </div>
      </div>
    );
  });
}
