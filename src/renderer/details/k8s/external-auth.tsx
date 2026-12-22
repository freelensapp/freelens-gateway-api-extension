import { Renderer } from "@freelensapp/extensions";
import { BackendReferenceDetails } from "./backend-reference";

import type { HTTPExternalAuthFilter } from "../../api/k8s/http-route-v1";

const {
  Component: { DrawerItem },
} = Renderer;

export interface ExternalAuthDetailsProps {
  object: Renderer.K8sApi.KubeObject;
  externalAuth: HTTPExternalAuthFilter;
}

// The body of an `ExternalAuth` filter, which a listener and a rule of an
// HTTPRoute have in the same type. It has no title, as the caller shows the
// one of the filter.
//
// The items show what the fields hold, not what a gateway does with them: that
// differs between releases under the same schema. An empty list of response
// headers copies none since Gateway API v1.7.1, and copied nearly all before,
// so it is "None", as the list has no entry. An empty list of request headers
// is `-`, as it does not mean that none is sent.
export function ExternalAuthDetails({ object, externalAuth }: ExternalAuthDetailsProps) {
  const { protocol, backendRef, grpc, http, forwardBody } = externalAuth;
  const allowedHeaders = (protocol === "GRPC" ? grpc : http)?.allowedHeaders ?? [];

  return (
    <>
      <DrawerItem name="Protocol">{protocol}</DrawerItem>
      <BackendReferenceDetails object={object} backendRef={backendRef} />
      <DrawerItem name="Path Prefix" hidden={!http?.path}>
        {http?.path}
      </DrawerItem>
      <DrawerItem name="Allowed Headers">{allowedHeaders.join(", ") || "-"}</DrawerItem>
      <DrawerItem name="Allowed Response Headers" hidden={!http}>
        {http?.allowedResponseHeaders?.join(", ") || "None"}
      </DrawerItem>
      <DrawerItem name="Forward Body Max Size" hidden={!forwardBody}>
        {`${forwardBody?.maxSize ?? 0} bytes`}
      </DrawerItem>
    </>
  );
}
