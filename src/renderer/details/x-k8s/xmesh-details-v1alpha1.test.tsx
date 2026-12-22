// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { XMeshDetails } from "./xmesh-details-v1alpha1";

import type { XMesh } from "../../api/x-k8s";
import type { MeshStatus } from "../../api/x-k8s/xmesh-v1alpha1";

afterEach(() => {
  cleanup();
});

function renderMesh(status?: MeshStatus) {
  render(<XMeshDetails object={{ spec: { controllerName: "example.com/mesh" }, status } as unknown as XMesh} />);
}

describe("XMeshDetails", () => {
  it("shows the supported features", () => {
    renderMesh({ supportedFeatures: [{ name: "Mesh" }, { name: "MeshClusterIPMatching" }] });

    expect(screen.getByText("Supported Features")).toBeDefined();
    expect(screen.getByText("Feature 1").nextElementSibling?.textContent).toBe("Mesh");
    expect(screen.getByText("Feature 2").nextElementSibling?.textContent).toBe("MeshClusterIPMatching");
  });

  it("leaves out the supported features when there is no status", () => {
    renderMesh();

    expect(screen.getByText("Controller Name")).toBeDefined();
    expect(screen.queryByText("Supported Features")).toBeNull();
  });
});
