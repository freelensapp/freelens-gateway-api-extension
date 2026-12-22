/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

// The fallback session: the experimental channel of Gateway API v1.3.0
// (`integration/fixtures/fallback/crds`), which serves TCPRoute, TLSRoute and
// UDPRoute only in v1alpha2, BackendTLSPolicy only in v1alpha3 and
// ReferenceGrant only in v1beta1, and has no ListenerSet v1, no
// XTelemetryPolicy, no XBackend and no XMesh. The pages of the first five fall
// back to the older version, and the pages of the others say that the cluster
// does not serve the kind. The session disconnects the kind cluster, sets up
// the CRDs, connects the cluster again, so that the app reads the CRDs anew,
// and leaves the cluster disconnected; it does not depend on another test file
// having run.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  appReady,
  connectApp,
  disconnectKindCluster,
  installExtension,
  kindViews,
  openDetails,
  openKindCluster,
  openListPage,
  openOverview,
  openUnavailablePage,
  setUpCluster,
  tearDownCluster,
} from "./extension-helpers";

import type { Frame } from "playwright";

import type { AppSession, PageId } from "./extension-helpers";

const fixtures = "fallback";

// The version each page is expected to fall back to, and the text to find in the
// details where the one of `kindViews` is of a field that v1.3.0 does not have:
// `useDefaultGateways` of a route is new in v1.4. The second rule of the
// TLSRoute has no backends, which only v1.1 to v1.3 allow.
const listed: [PageId, string, string?][] = [
  ["tcproute", "gateway.networking.k8s.io/v1alpha2", "Backend References"],
  ["tlsroute", "gateway.networking.k8s.io/v1alpha2", "Rule 2"],
  ["udproute", "gateway.networking.k8s.io/v1alpha2", "Backend References"],
  ["referencegrant", "gateway.networking.k8s.io/v1beta1"],
  ["backendtlspolicy", "gateway.networking.k8s.io/v1alpha3"],
];

// ReferenceGrant has no status, so the Overview does not show it.
const onOverview = listed.map(([pageId]) => pageId).filter((pageId) => pageId !== "referencegrant");

// The kinds of which the CRDs serve no version the extension models.
const unavailable: PageId[] = ["listenerset", "xtelemetrypolicy", "xbackend", "xmesh"];

describe.skipIf(!(await appReady({ cluster: true })))(`Gateway API views, ${fixtures} CRDs`, () => {
  let session: AppSession | undefined;
  let frame: Frame;

  beforeAll(
    async () => {
      session = await connectApp();
      await disconnectKindCluster(session);
      setUpCluster(fixtures);
      await installExtension(session);
      frame = await openKindCluster(session);
    },
    10 * 60 * 1000,
  );

  afterAll(
    async () => {
      let errors: string[] = [];

      try {
        // The errors first: the app refreshes the cluster while it disconnects,
        // and logs errors of its own when the refresh loses the race.
        errors = (await session?.stopCollecting()) ?? [];

        // The cluster then: the app watches the CRDs, and would log errors
        // for CRDs deleted under it.
        if (session) {
          await disconnectKindCluster(session);
        }

        await session?.close();
      } finally {
        tearDownCluster(fixtures);
      }

      expect(errors).toEqual([]);
    },
    10 * 60 * 1000,
  );

  // The first view after the namespace is selected on the HTTP Routes page, so
  // that the Overview loads every other kind itself: after the list pages it
  // would find their stores loaded.
  it("shows each kind with one object on the Overview", async () => {
    await openOverview(frame, onOverview);
  });

  for (const [pageId, apiVersion, detailsText] of listed) {
    it(`lists the ${kindViews[pageId].title} object and shows its ${apiVersion} details`, async () => {
      const row = await openListPage(frame, pageId);

      expect(await openDetails(frame, pageId, row, detailsText)).toBe(apiVersion);
    });
  }

  for (const pageId of unavailable) {
    it(`says that the cluster does not serve ${kindViews[pageId].title}`, async () => {
      await openUnavailablePage(frame, pageId);
    });
  }
});
