import { Renderer } from "@freelensapp/extensions";

import type { HTTPHeader } from "../../api/k8s/http-route-v1";

const {
  Component: { DrawerParamToggler },
} = Renderer;

export interface HeaderValueProps {
  object: Renderer.K8sApi.KubeObject;
  header: HTTPHeader;
  /** default: the name of the header */
  label?: string;
}

// The value of a header that is sent to a backend or a client, which can be a
// credential: the toggler renders it only once it is opened. The key has the id
// of the object, so that a value shown for one object does not leave that of the
// next one open.
export function HeaderValue({ object, header, label = header.name }: HeaderValueProps) {
  return (
    <DrawerParamToggler key={object.getId()} label={label}>
      {header.value}
    </DrawerParamToggler>
  );
}
