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
import { createElement, type ReactNode } from "react";
import { vi } from "vitest";

class LensExtensionKubeObject {
  // The host returns the store it registered for one of the class's
  // `crd.apiVersions`, and throws when there is none. Without a host there is
  // never one; a test that needs a store spies on `getStore` of its class.
  static getStore(): never {
    throw new Error(`Store for ${this.name} is not registered. Extension won't work correctly.`);
  }
}

// The models' Api and Store classes extend these, so a test that imports a
// model module needs them to exist. No test calls them.
class KubeApi {}
class KubeObjectStore {}

// The host's registry of the APIs the cluster serves. Without a host it has
// none; a test that needs one spies on `getApi`.
const apiManager = {
  getApi: (): undefined => undefined,
};

// The host's helper takes the kind and the versions of a registration from the
// model class. Its checks of the class and the columns are left out.
function columnsFor(
  { kind, crd }: { kind: string; crd: { apiVersions: readonly string[] } },
  { columns }: { columns: Record<string, unknown> },
) {
  return { kind, apiVersions: [...crd.apiVersions], columns: { ...columns } };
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

function DrawerTitle({ children }: { children?: ReactNode }) {
  return createElement("h2", null, children);
}

function BadgeBoolean({ value }: { value: boolean }) {
  return createElement("span", null, String(value));
}

function LinkToObject({ objectRef }: { objectRef?: { name?: string } }) {
  return createElement("a", null, objectRef?.name);
}

export const Renderer = {
  Component: {
    BadgeBoolean,
    DrawerItem,
    DrawerTitle,
    Icon,
    LinkToObject,
  },
  K8sApi: {
    apiManager,
    columnsFor,
    KubeApi,
    KubeObjectStore,
    LensExtensionKubeObject,
  },
  Util: {
    createReactKey: (value: unknown) => JSON.stringify(value),
  },
};

export const Common = {
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
};
