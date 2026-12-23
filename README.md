# @freelensapp/gateway-api-extension

[![Home](https://img.shields.io/badge/%F0%9F%8F%A0-freelens.app-02a7a0)](https://freelens.app)
[![GitHub](https://img.shields.io/github/stars/freelensapp/freelens-gateway-api-extension?style=flat&label=GitHub%20%E2%AD%90)](https://github.com/freelensapp/freelens-gateway-api-extension)
[![DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/freelensapp/freelens-gateway-api-extension)
[![Release](https://img.shields.io/github/v/release/freelensapp/freelens-gateway-api-extension?display_name=tag&sort=semver)](https://github.com/freelensapp/freelens-gateway-api-extension)
[![Integration tests](https://github.com/freelensapp/freelens-gateway-api-extension/actions/workflows/integration-tests.yaml/badge.svg?branch=main)](https://github.com/freelensapp/freelens-gateway-api-extension/actions/workflows/integration-tests.yaml)
[![npm](https://img.shields.io/npm/v/@freelensapp/gateway-api-extension.svg)](https://www.npmjs.com/package/@freelensapp/gateway-api-extension)

## Overview

This extension adds support for the
[Kubernetes Gateway API](https://gateway-api.sigs.k8s.io/) to
[Freelens](https://freelens.app). The Gateway API is an official Kubernetes
project that provides expressive, extensible, and role-oriented interfaces
for service networking, designed as the successor to the Ingress API.

The extension adds a "Gateway API" entry to the cluster menu, for the
standard and experimental resources of the `gateway.networking.k8s.io` and
`gateway.networking.x-k8s.io` API groups:

- **Overview.** One chart or card per installed kind with the number of objects
  that are Ready, Not Ready, In Progress or Unknown, filtered by namespace,
  and below them the events of the Gateway API objects. The title of a chart,
  or the card, opens the list of its kind. The overview style of the Freelens
  preferences chooses between charts and cards.
- **One list per kind.** Each kind has a page that lists its objects, with
  sort and search. A kind served in more than one API version is listed in
  the newest one the cluster serves, and the page says so when the cluster
  serves none.
- **Details.** The details panel of every kind and version shows the status
  conditions, the spec fields and links to the referenced objects. A backend,
  parent or target reference links to the object of its group and kind, such
  as an XBackend, and shows only its name when the cluster serves no such
  kind. A reference to a TLS or CA certificate in a Secret or a ConfigMap also
  shows, on request, the certificates in it: subject, issuer, names and
  validity.
- **One sidebar entry per kind.** While the extension is enabled, the Gateway
  API kinds are left out of the Custom Resources tree of the cluster sidebar,
  so each is listed once, under "Gateway API".

<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="
      https://raw.githubusercontent.com/freelensapp/freelens-gateway-api-extension/main/docs/images/overview-dark.png
    "
  >
  <source
    media="(prefers-color-scheme: light)"
    srcset="
      https://raw.githubusercontent.com/freelensapp/freelens-gateway-api-extension/main/docs/images/overview-light.png
    "
  >
  <img alt="The Overview: a chart per kind with the status of its objects" src="docs/images/overview-light.png">
</picture>

<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="
      https://raw.githubusercontent.com/freelensapp/freelens-gateway-api-extension/main/docs/images/gateway-dark.png
    "
  >
  <source
    media="(prefers-color-scheme: light)"
    srcset="
      https://raw.githubusercontent.com/freelensapp/freelens-gateway-api-extension/main/docs/images/gateway-light.png
    "
  >
  <img alt="The details of a Gateway, with the certificate of a listener" src="docs/images/gateway-light.png">
</picture>

## Requirements

- Freelens >= 2.2.0
- Kubernetes >= 1.26
- Gateway API CRDs >= 1.1 installed in the cluster (see the [Gateway API installation guide](https://gateway-api.sigs.k8s.io/guides/))

## Supported APIs

### gateway.networking.k8s.io

| API Version | Kind               | Short Name   | Scope      | Description                                                        |
| ----------- | ------------------ | ------------ | ---------- | ------------------------------------------------------------------ |
| v1          | `GatewayClass`     | `gc`         | Cluster    | Defines a class of Gateways sharing a common controller            |
| v1          | `Gateway`          | `gtw`        | Namespaced | Describes an instance of a service-traffic handling infrastructure |
| v1          | `HTTPRoute`        |              | Namespaced | Routes HTTP and HTTPS traffic to backends                          |
| v1          | `GRPCRoute`        |              | Namespaced | Routes gRPC traffic to backends                                    |
| v1          | `TLSRoute`         |              | Namespaced | Routes TLS traffic to backends based on SNI                        |
| v1          | `TCPRoute`         |              | Namespaced | Routes TCP traffic to backends                                     |
| v1          | `UDPRoute`         |              | Namespaced | Routes UDP traffic to backends                                     |
| v1          | `BackendTLSPolicy` | `btlspolicy` | Namespaced | Configures TLS for connections from a Gateway to backends          |
| v1          | `ReferenceGrant`   | `refgrant`   | Namespaced | Allows cross-namespace references to Gateway API resources         |
| v1          | `ListenerSet`      | `lset`       | Namespaced | Extends a Gateway with additional listeners                        |
| v1alpha3    | `TLSRoute`         |              | Namespaced | Routes TLS traffic to backends based on SNI (v1alpha3 variant)     |
| v1alpha3    | `BackendTLSPolicy` | `btlspolicy` | Namespaced | Configures TLS for connections to backends (v1alpha3 variant)      |
| v1alpha2    | `TLSRoute`         |              | Namespaced | Routes TLS traffic to backends based on SNI (v1alpha2 variant)     |
| v1alpha2    | `TCPRoute`         |              | Namespaced | Routes TCP traffic to backends (v1alpha2 variant)                  |
| v1alpha2    | `UDPRoute`         |              | Namespaced | Routes UDP traffic to backends (v1alpha2 variant)                  |
| v1beta1     | `ReferenceGrant`   | `refgrant`   | Namespaced | Allows cross-namespace references (v1beta1 variant)                |

### gateway.networking.x-k8s.io

Experimental APIs from the Kubernetes SIG Network incubation group.

| API Version | Kind                    | Short Name         | Scope      | Description                                                                                                   |
| ----------- | ----------------------- | ------------------ | ---------- | ------------------------------------------------------------------------------------------------------------- |
| v1alpha1    | `XBackendTrafficPolicy` | `xbtrafficpolicy`  | Namespaced | Configures backend traffic policies such as retry budgets and session persistence                             |
| v1alpha1    | `XTelemetryPolicy`      | `xtelemetrypolicy` | Namespaced | Configures the distributed tracing of a Gateway: the collector, the sampling and the span attributes          |
| v1alpha1    | `XBackend`              | `xbackend`         | Namespaced | Describes a backend destination, an external hostname or selected endpoints, and how a Gateway connects to it |
| v1alpha1    | `XMesh`                 | `mesh`             | Cluster    | Describes a service mesh implementation                                                                       |

## Install

Open Freelens and go to Extensions (`ctrl`+`shift`+`E` or
`cmd`+`shift`+`E`). The field at the top takes a package name, the URL of a
tarball, or the path to a tarball or a directory.

### From the registry

Enter `@freelensapp/gateway-api-extension` and press Install.

Alternatively, open the following URL in the browser to install directly:

[freelens://app/extensions/install/%40freelensapp%2Fgateway-api-extension](freelens://app/extensions/install/%40freelensapp%2Fgateway-api-extension)

### From a release tarball

Each [release](https://github.com/freelensapp/freelens-gateway-api-extension/releases)
has the extension as `freelensapp-gateway-api-extension-<version>.tgz`, with
its checksum in `freelensapp-gateway-api-extension-<version>.tgz.sha256`. The
0.x releases are for Freelens 1; use a later one with Freelens 2.

- Enter the URL of the `.tgz` asset and press Install. Freelens downloads the
  `.tgz.sha256` next to it and checks the tarball against it.
- Or download both files into one directory and enter the path to the `.tgz`,
  or drop the `.tgz` on the Freelens window. Freelens checks it against the
  `.tgz.sha256` next to it.

### From a directory

Build the extension (see below), then enter the path to your checkout, the
directory with `package.json`, and press Install. Freelens runs the extension
from that directory, from the files in `dist/`, and lists it as unverified.
This is how you work on the extension: see
[Development loop](#development-loop).

## Build from the source

### Prerequisites

Use [NVM](https://github.com/nvm-sh/nvm),
[mise-en-place](https://mise.jdx.dev/), or
[windows-nvm](https://github.com/coreybutler/nvm-windows) to install the
Node.js version in `.nvmrc`.

From the root of this repository:

```sh
nvm install
# or
mise install
# or
winget install CoreyButler.NVMforWindows
nvm install "$(cat .nvmrc)"
nvm use "$(cat .nvmrc)"
```

Install pnpm. `mise install` above already did, otherwise use any other
installer:

```sh
curl -fsSL https://get.pnpm.io/install.sh | sh -
# or
brew install pnpm
# or
winget install pnpm.pnpm
# or
npm install -g pnpm
```

Any recent pnpm works: in this repository it switches itself to the version
of `packageManager` in `package.json`.

### Build extension

```sh
pnpm install
pnpm build
```

The extension is built into `dist/`. To pack it into a tarball:

```sh
pnpm pack
```

One script to bump the prerelease version, build and pack the extension for
testing:

```sh
pnpm pack:dev
```

The tarball is placed in the current directory. Install it as described in
[From a release tarball](#from-a-release-tarball).

### Development loop

Install the extension from your checkout once, as described in
[From a directory](#from-a-directory), then run:

```sh
pnpm dev
```

It rebuilds the extension whenever a source file changes, and Freelens
reloads the extension after each rebuild, without a restart and without
packing. Stop it with `ctrl`+`C`.

Neither `pnpm build` nor `pnpm dev` type-checks; run `pnpm type:check` for
that. A change to `main` or `renderer` in `package.json` needs Freelens
restarted once.

To check the extension in Freelens with an AI agent, see "Checking the
Extension in Freelens Dev" in [AGENTS.md](AGENTS.md).

### Check the code

```sh
pnpm type:check
pnpm test:unit
pnpm lint:check
pnpm knip:check
```

and, for the formats that Biome does not cover:

```sh
pnpm trunk:check
```

### Integration tests

The integration tests drive Freelens dev, started from a
[freelensapp/freelens](https://github.com/freelensapp/freelens) checkout,
against a [kind](https://kind.sigs.k8s.io/) cluster. In the Freelens checkout:

```sh
pnpm dev
```

Freelens dev lists no cluster until a kubeconfig is added in Preferences >
Kubernetes > Kubeconfig Syncs. Add one with the kind cluster, for example:

```sh
kubectl config view --minify --flatten --context kind-kind > ~/kind-kind.kubeconfig
```

Then, with the kind cluster running, in the extension repository:

```sh
pnpm build
pnpm test:integration
```

The tests install the checkout in place, replacing any other installation of
the extension in Freelens dev. They apply the Gateway API CRDs of two releases
in turn and delete them afterwards, and with them every Gateway API object, so
use a kind cluster with nothing worth keeping. Without Freelens dev or the
cluster the tests are skipped.

Optional variables:

- `TEST_KIND_CLUSTER_NAME`: the kind cluster, `kind` by default, used
  through the context `kind-<name>`.
- `FREELENS_CDP_URL`: the CDP endpoint of Freelens dev,
  `http://127.0.0.1:9223` by default.
- `FREELENS_MAIN_LOG`: a log of the main process to check for errors, such
  as its `lens.log`. Without it only the renderer's errors are checked.

## License

Copyright (c) 2025-2026 Freelens Authors.

[MIT License](https://opensource.org/licenses/MIT)
