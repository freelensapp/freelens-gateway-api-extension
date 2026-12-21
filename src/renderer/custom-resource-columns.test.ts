import { describe, expect, it } from "vitest";
import fallbackColumns from "../../integration/fixtures/fallback/printer-columns.json";
import latestColumns from "../../integration/fixtures/latest/printer-columns.json";
import { customResourceColumns } from "./custom-resource-columns";
import { customResources } from "./custom-resources";

// The names of the printer columns of the CRDs that the integration tests
// install, by kind and served version, extracted from the CRDs (see "CRD
// KubeObject Pattern" in AGENTS.md).
const releases: [string, Record<string, string[]>][] = [
  ["latest", latestColumns],
  ["fallback", fallbackColumns],
];

// The registered columns, by kind and version, as in the fixtures.
const registered = customResourceColumns.flatMap(({ kind, apiVersions, columns }) =>
  apiVersions.map((apiVersion): [string, string[]] => [`${kind} ${apiVersion}`, Object.keys(columns)]),
);

describe("customResourceColumns", () => {
  it.each(releases)("names only columns that the CRDs of the %s fixtures have", (_, crdColumns) => {
    const unknown = registered.flatMap(([version, columns]) => {
      const known = crdColumns[version];

      // A release that does not serve the version has nothing to compare.
      return known ? columns.filter((column) => !known.includes(column)).map((column) => `${version}: ${column}`) : [];
    });

    expect(unknown).toEqual([]);
  });

  it("names only versions that the latest CRDs serve", () => {
    expect(registered.map(([version]) => version).filter((version) => !(version in latestColumns))).toEqual([]);
  });

  it("hides every column it names but the hostnames of HTTPRoute, which it renders", () => {
    const rendered = customResourceColumns.flatMap(({ kind, columns }) =>
      Object.entries(columns)
        .filter(([, column]) => !column.hidden)
        .map(([name]) => `${kind}: ${name}`),
    );

    expect(rendered).toEqual(["HTTPRoute: Hostnames"]);
  });

  // The host never shows `Age` in the details. A column that a new release
  // adds shows up here, to be hidden if the panel of the kind shows it.
  it("leaves only the hostnames of GRPCRoute to the host", () => {
    const columnsOf = new Map(registered);
    const shown = customResources
      .flatMap(({ kind, crd }) => (crd?.apiVersions ?? []).map((apiVersion) => `${kind} ${apiVersion}`))
      .flatMap((version) =>
        (latestColumns as Record<string, string[]>)[version]
          .filter((column) => column !== "Age" && !columnsOf.get(version)?.includes(column))
          .map((column) => `${version}: ${column}`),
      )
      .sort();

    expect(shown).toEqual(["GRPCRoute gateway.networking.k8s.io/v1: Hostnames"]);
  });
});
