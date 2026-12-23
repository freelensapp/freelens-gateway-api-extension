// Minimal stub of `@freelensapp/extensions` for unit tests.
//
// The published package is a shim that reads `Common`, `Main` and `Renderer`
// off `globalThis.FreelensExtensionApi`, which the Freelens host sets before it
// loads an extension. A Vitest process has no host, so importing the real
// package throws. `vitest.config.ts` aliases the import to this file instead.
// The package ships no mocks of its own to use in its place.
//
// Only the surface the tests exercise is stubbed here, and only at runtime: the
// tests are type-checked against the real declaration of the package. Extend it
// as the tests need more of the host API.
import { createElement, type ReactNode, useState } from "react";
import { vi } from "vitest";

class LensExtensionKubeObject {
  // The host returns the store it registered for one of the class's
  // `crd.apiVersions`, and throws when there is none. Without a host there is
  // never one; a test that needs a store spies on `getStore` of its class.
  static getStore(): never {
    throw new Error(`Store for ${this.name} is not registered. Extension won't work correctly.`);
  }
}

// The extension's own class extends it, and a test reads its registrations.
class LensExtension {}

// The models' Api and Store classes extend these, so a test that imports a
// model module needs them to exist. No test calls them.
class KubeApi {}
class KubeObjectStore {}

// The host's registry of the APIs the cluster serves. Without a host it has
// none; a test that needs one spies on `getApi`.
interface RegisteredApi {
  kind: string;
  apiVersionWithGroup: string;
}

const apiManager = {
  getApi: (_find: (api: RegisteredApi) => boolean): RegisteredApi | undefined => undefined,
  // As the host's, a search with `getApi`, so that spying on that is enough.
  getApiByKind: (kind: string, apiVersion: string) =>
    apiManager.getApi((api) => api.kind === kind && api.apiVersionWithGroup === apiVersion),
};

// The host's APIs of one kind each. Without a host they find no object; a test
// that needs one, or an error, spies on `get`.
const configMapApi = { get: async (): Promise<unknown> => null };
const secretsApi = { get: async (): Promise<unknown> => null };

// The host's helper takes the kind and the versions of a registration from the
// model class. Its checks of the class and the columns are left out.
function columnsFor(
  { kind, crd }: { kind: string; crd: { apiVersions: readonly string[] } },
  { columns }: { columns: Record<string, unknown> },
) {
  return { kind, apiVersions: [...crd.apiVersions], columns: { ...columns } };
}

// Its details helper takes them from the class too.
function detailsFor(
  { kind, crd }: { kind: string; crd: { apiVersions: readonly string[] } },
  { priority, Details }: { priority?: number; Details: unknown },
) {
  return { kind, apiVersions: [...crd.apiVersions], priority, components: { Details } };
}

// The host's icon, as an element with the content of its tooltip, so that a
// test finds the tooltip's text.
function Icon({ material, tooltip }: { material?: string; tooltip?: { children?: ReactNode } }) {
  return createElement("i", { "data-material": material }, tooltip?.children);
}

// The host's items of a details panel, as elements with their name and content.
function DrawerItem({ name, hidden, children }: { name: ReactNode; hidden?: boolean; children?: ReactNode }) {
  return hidden
    ? null
    : createElement("div", null, createElement("dt", null, name), createElement("dd", null, children));
}

// The host shows a badge per label, with the text `key=value`, and nothing
// without labels.
function DrawerItemLabels({ labels, ...props }: { name: ReactNode; labels: Record<string, string>; hidden?: boolean }) {
  const badges = Object.entries(labels).map(([key, value]) => createElement(Badge, { key, label: `${key}=${value}` }));

  return badges.length > 0 ? createElement(DrawerItem, props, badges) : null;
}

function DrawerTitle({ children }: { children?: ReactNode }) {
  return createElement("h2", null, children);
}

// The host renders the content only while the toggler is open.
function DrawerParamToggler({ label, children }: { label: ReactNode; children?: ReactNode }) {
  const [open, setOpen] = useState(false);

  return createElement(
    "div",
    null,
    createElement("span", null, label),
    createElement("button", { onClick: () => setOpen(!open) }, open ? "Hide" : "Show"),
    open && children,
  );
}

// The host's table of a details panel, as elements with the roles of a table.
const tableElement = (role: string) =>
  function TableElement({ children }: { children?: ReactNode }) {
    return createElement("div", { role }, children);
  };

function Badge({ label }: { label?: ReactNode }) {
  return createElement("span", null, label);
}

// With the texts of the host, which shows a value that is not set as a dash.
function BadgeBoolean({ value }: { value?: boolean }) {
  return createElement(Badge, { label: value === undefined ? "-" : value ? "True" : "False" });
}

// The host shows the content, and a tooltip on hover.
function WithTooltip({ children }: { children?: ReactNode }) {
  return createElement("span", null, children);
}

function LinkToObject({ objectRef }: { objectRef?: { name?: string; namespace?: string } }) {
  return createElement("a", { "data-namespace": objectRef?.namespace }, objectRef?.name);
}

// The host parses the certificates in the data and shows those alone. Here every
// value is shown, decoded, so that a test sees all that the component is given.
function SecretCertificates({ data }: { data: Partial<Record<string, string>> }) {
  return Object.entries(data).map(([key, value = ""]) =>
    createElement("pre", { key, "data-testid": `${key}-certificate` }, Buffer.from(value, "base64").toString("utf-8")),
  );
}

interface StatusCardProps {
  title: string;
  statuses: readonly { label: string; count: number }[];
  emptyText?: string;
  onClick?: () => void;
  "data-testid"?: string;
}

// The legend of the host's status chart and card: the statuses with items, or
// the empty text. The host's own ring and bar are left out.
function statusLegend({ statuses, emptyText }: StatusCardProps) {
  const shown = statuses.filter(({ count }) => count > 0);

  return shown.length > 0
    ? shown.map(({ label, count }) => createElement("li", { key: label }, `${label}: ${count}`))
    : createElement("p", null, emptyText);
}

const statusTotal = ({ statuses }: StatusCardProps) => statuses.reduce((sum, { count }) => sum + count, 0);

// Of the host's chart, the title is a button, with the total.
function StatusChart(props: StatusCardProps) {
  const { title, onClick, "data-testid": testId } = props;

  return createElement(
    "section",
    { "aria-label": title, "data-testid": testId },
    createElement("button", { onClick, "data-testid": `${testId}-title` }, `${title} (${statusTotal(props)})`),
    statusLegend(props),
  );
}

// The host's card is a button as a whole, with the total apart from the title.
function StatusCard(props: StatusCardProps) {
  const { title, onClick, "data-testid": testId } = props;

  return createElement(
    "button",
    { onClick, "data-testid": testId },
    createElement("span", null, title),
    createElement("span", { "data-testid": `${testId}-total` }, statusTotal(props)),
    statusLegend(props),
  );
}

export const Renderer = {
  LensExtension,
  Component: {
    Badge,
    BadgeBoolean,
    DrawerItem,
    DrawerItemLabels,
    DrawerParamToggler,
    DrawerTitle,
    Icon,
    LinkToObject,
    SecretCertificates,
    StatusCard,
    StatusChart,
    Table: tableElement("table"),
    TableCell: tableElement("cell"),
    TableHead: tableElement("row"),
    TableRow: tableElement("row"),
    WithTooltip,
  },
  K8sApi: {
    apiManager,
    columnsFor,
    configMapApi,
    detailsFor,
    KubeApi,
    KubeObjectStore,
    LensExtensionKubeObject,
    secretsApi,
  },
  Util: {
    createReactKey: (value: unknown) => JSON.stringify(value),
  },
};

export const Common = {
  App: {
    Preferences: {
      // The default of the host. It is observable there; a test that switches
      // the style spies on it with an observable.
      getOverviewStyle: () => "charts",
    },
  },
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
};
