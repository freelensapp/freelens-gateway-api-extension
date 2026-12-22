import { Renderer } from "@freelensapp/extensions";
import {
  formatMirroredRequests,
  formatPathModifier,
  type HTTPCORSFilter,
  type HTTPHeader,
  type HTTPHeaderFilter,
  type HTTPPathModifier,
  type HTTPRequestRedirectFilter,
  type HTTPRouteFilter,
} from "../../api/k8s/http-route-v1";
import { BackendReferenceDetails } from "./backend-reference";
import { ExternalAuthDetails } from "./external-auth";
import { FilterTitle } from "./filter-title";
import { HeaderValue } from "./header-value";
import { ReferenceLink } from "./reference-link";

import type { LocalObjectReference } from "../../api/k8s/types";

const {
  Component: { DrawerItem },
} = Renderer;

type ObjectProps = { object: Renderer.K8sApi.KubeObject };

function HeaderValues({ object, name, headers = [] }: ObjectProps & { name: string; headers?: HTTPHeader[] }) {
  return (
    <DrawerItem name={name} hidden={headers.length === 0}>
      {headers.map((header) => (
        <HeaderValue key={header.name} object={object} header={header} />
      ))}
    </DrawerItem>
  );
}

function HeaderModifierDetails({ object, set, add, remove }: ObjectProps & HTTPHeaderFilter) {
  return (
    <>
      <HeaderValues object={object} name="Set Headers" headers={set} />
      <HeaderValues object={object} name="Add Headers" headers={add} />
      <DrawerItem name="Remove Headers" hidden={!remove?.length}>
        {remove?.join(", ")}
      </DrawerItem>
    </>
  );
}

function PathModifierDetails({ path }: { path?: HTTPPathModifier }) {
  return (
    <DrawerItem name="Path" hidden={!path}>
      {path && formatPathModifier(path)}
    </DrawerItem>
  );
}

// Only what is set: without a scheme, a hostname, a path or a port, the
// redirect takes that of the request or derives it from the listener.
function RequestRedirectDetails({ scheme, hostname, path, port, statusCode }: HTTPRequestRedirectFilter) {
  return (
    <>
      <DrawerItem name="Scheme" hidden={!scheme}>
        {scheme}
      </DrawerItem>
      <DrawerItem name="Hostname" hidden={!hostname}>
        {hostname}
      </DrawerItem>
      <PathModifierDetails path={path} />
      <DrawerItem name="Port" hidden={port === undefined}>
        {port}
      </DrawerItem>
      <DrawerItem name="Status Code">{statusCode ?? 302}</DrawerItem>
    </>
  );
}

function CORSDetails(cors: HTTPCORSFilter) {
  const lists = {
    "Allow Origins": cors.allowOrigins,
    "Allow Methods": cors.allowMethods,
    "Allow Headers": cors.allowHeaders,
    "Expose Headers": cors.exposeHeaders,
  };

  return (
    <>
      {Object.entries(lists).map(([name, values]) => (
        <DrawerItem key={name} name={name} hidden={!values?.length}>
          {values?.join(", ")}
        </DrawerItem>
      ))}
      <DrawerItem name="Allow Credentials" hidden={cors.allowCredentials === undefined}>
        {String(cors.allowCredentials)}
      </DrawerItem>
      <DrawerItem name="Max Age">{`${cors.maxAge ?? 5} seconds`}</DrawerItem>
    </>
  );
}

function ExtensionRefDetails({ object, extensionRef }: ObjectProps & { extensionRef: LocalObjectReference }) {
  const { group, kind, name } = extensionRef;

  return (
    <>
      <DrawerItem name="Group">{group || "-"}</DrawerItem>
      <DrawerItem name="Kind">{kind}</DrawerItem>
      <DrawerItem name="Name">
        <ReferenceLink object={object} group={group} kind={kind} name={name} namespace={object.getNs()} />
      </DrawerItem>
    </>
  );
}

function FilterDetails({ object, filter }: ObjectProps & { filter: HTTPRouteFilter }) {
  const { requestMirror, requestRedirect, urlRewrite, cors, externalAuth, extensionRef } = filter;
  const mirroredRequests = requestMirror && formatMirroredRequests(requestMirror);

  return (
    <>
      <HeaderModifierDetails object={object} {...filter.requestHeaderModifier} />
      <HeaderModifierDetails object={object} {...filter.responseHeaderModifier} />
      {requestMirror && (
        <>
          <BackendReferenceDetails object={object} backendRef={requestMirror.backendRef} />
          <DrawerItem name="Mirrored Requests" hidden={!mirroredRequests}>
            {mirroredRequests}
          </DrawerItem>
        </>
      )}
      {requestRedirect && <RequestRedirectDetails {...requestRedirect} />}
      {urlRewrite && (
        <>
          <DrawerItem name="Hostname" hidden={!urlRewrite.hostname}>
            {urlRewrite.hostname}
          </DrawerItem>
          <PathModifierDetails path={urlRewrite.path} />
        </>
      )}
      {cors && <CORSDetails {...cors} />}
      {externalAuth && <ExternalAuthDetails object={object} externalAuth={externalAuth} />}
      {extensionRef && <ExtensionRefDetails object={object} extensionRef={extensionRef} />}
    </>
  );
}

export interface FiltersProps extends ObjectProps {
  /** Those of an HTTPRoute, which the filters of a GRPCRoute and a listener are among by their types. */
  filters?: HTTPRouteFilter[];
}

// A list of filters, in its order: per filter, its title and the fields of its
// type. It comes last in what the filters belong to, as an item below it would
// look like one of the last filter. A list can have the same filter twice.
export function Filters({ object, filters = [] }: FiltersProps) {
  return (
    <>
      {filters.map((filter, index) => (
        <div key={`filter-${index}`}>
          <FilterTitle index={index} type={filter.type} />
          <FilterDetails object={object} filter={filter} />
        </div>
      ))}
    </>
  );
}
