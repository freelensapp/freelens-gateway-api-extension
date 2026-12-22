import { Renderer } from "@freelensapp/extensions";
import {
  getSessionCookie,
  getSessionName,
  getSessionPersistenceType,
  type SessionPersistence,
} from "../../api/k8s/types";

const {
  Component: { DrawerItem },
} = Renderer;

export interface SessionPersistenceDetailsProps {
  sessionPersistence: SessionPersistence;
}

// The session persistence of a backend, as an XBackendTrafficPolicy and an
// XBackend have it, and of a rule of an HTTPRoute and a GRPCRoute. It has no
// title, as in a rule it is inside an item.
export function SessionPersistenceDetails({ sessionPersistence }: SessionPersistenceDetailsProps) {
  const type = getSessionPersistenceType(sessionPersistence);
  const name = getSessionName(sessionPersistence);
  const cookie = getSessionCookie(sessionPersistence);

  return (
    <>
      <DrawerItem name="Type">{type}</DrawerItem>
      <DrawerItem name={`${type} Name`} hidden={!name}>
        {name}
      </DrawerItem>
      <DrawerItem name="Cookie Path" hidden={!cookie?.path}>
        {cookie?.path}
      </DrawerItem>
      <DrawerItem name="Cookie Lifetime Type" hidden={!cookie}>
        {cookie?.lifetimeType ?? "Session"}
      </DrawerItem>
      <DrawerItem name="Absolute Timeout" hidden={!sessionPersistence.absoluteTimeout}>
        {sessionPersistence.absoluteTimeout}
      </DrawerItem>
      <DrawerItem name="Idle Timeout" hidden={!sessionPersistence.idleTimeout}>
        {sessionPersistence.idleTimeout}
      </DrawerItem>
    </>
  );
}
