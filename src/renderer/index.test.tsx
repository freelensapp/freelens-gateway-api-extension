// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { customResources } from "./custom-resources";
import GatewayApiRenderer from "./index";
import { kinds } from "./pages/overview-kinds";

// The Overview needs more of the host than the stub has, and is not rendered here.
vi.mock("./pages/overview", () => ({ OverviewPage: () => null }));

// The host creates the extension with its manifest, which no registration reads.
const extension = new (GatewayApiRenderer as unknown as new () => GatewayApiRenderer)();

afterEach(() => {
  cleanup();
});

const versionsOf = (apiVersions: readonly string[] = []) =>
  apiVersions.map((apiVersion) => apiVersion.slice(apiVersion.lastIndexOf("/") + 1));

describe("GatewayApiRenderer", () => {
  // The stub's `getStore()` throws for every version, so each page names the
  // versions it tried, in the order in which it prefers them.
  it.each(kinds.map((versions) => [versions[0].crd.title, versions] as const))(
    "tries the versions of %s on their page in the order of the Overview",
    (title, versions) => {
      const page = extension.clusterPages.find(({ id }) => id === versions[0].crd.singular);

      if (!page) {
        throw new Error(`no page ${versions[0].crd.singular}`);
      }

      render(<page.components.Page />);

      expect(screen.getByText(`${title} Not Available`)).toBeDefined();
      expect(
        screen.getByText(versions.flatMap(({ crd }) => versionsOf(crd.apiVersions)).join(", "), { selector: "code" }),
      ).toBeDefined();
    },
  );

  it("registers a details panel for every kind and version", () => {
    const registered = extension.kubeObjectDetailItems.map(({ kind, apiVersions }) => `${kind} ${apiVersions.join()}`);
    const expected = customResources.map(({ kind, crd }) => `${kind} ${crd?.apiVersions.join()}`);

    expect(registered.sort()).toEqual(expected.sort());
  });
});
