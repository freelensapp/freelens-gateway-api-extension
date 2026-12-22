// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ReferenceGrantDetails } from "./reference-grant-details-v1";
import { ReferenceGrantDetails as ReferenceGrantDetails_v1beta1 } from "./reference-grant-details-v1beta1";

import type { ComponentType } from "react";

import type { ReferenceGrantSpec } from "../../api/k8s/reference-grant-v1";

afterEach(() => {
  cleanup();
});

const panels = {
  "ReferenceGrant v1": ReferenceGrantDetails,
  "ReferenceGrant v1beta1": ReferenceGrantDetails_v1beta1,
};

const getItem = (name: string) => screen.getByText(name, { selector: "dt" }).nextElementSibling;

describe.each(Object.entries(panels))("the panel of %s", (_name, Details) => {
  function renderGrant(spec?: ReferenceGrantSpec) {
    const Panel = Details as unknown as ComponentType<{ object: unknown }>;

    render(<Panel object={{ spec }} />);
  }

  it("shows what the grant allows", () => {
    renderGrant({
      from: [{ group: "gateway.networking.k8s.io", kind: "HTTPRoute", namespace: "web" }],
      to: [{ group: "", kind: "Service" }],
    });

    expect(screen.getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      ...["Group", "Kind", "Namespace"],
      ...["gateway.networking.k8s.io", "HTTPRoute", "web"],
      ...["Group", "Kind", "Name"],
      ...["-", "Service", "-"],
    ]);
    expect(screen.queryByText("From", { selector: "dt" })).toBeNull();
    expect(screen.queryByText("To", { selector: "dt" })).toBeNull();
  });

  it("leaves the name and the namespace to the host, which shows them above the panel", () => {
    renderGrant({ from: [], to: [] });

    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["From", "To"]);
  });

  // `spec` is optional in Gateway API v1.1 to v1.5.
  it("shows a grant without a spec", () => {
    renderGrant();

    expect(getItem("From")?.textContent).toBe("-");
    expect(getItem("To")?.textContent).toBe("-");
  });
});
