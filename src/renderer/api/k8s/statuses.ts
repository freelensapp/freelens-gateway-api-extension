/**
 * Status categorization for Gateway API resources.
 *
 * Gateway API resources report their state through `Condition`s, but the
 * location of those conditions depends on the resource:
 *
 * - Top-level `status.conditions[]`: Gateway, GatewayClass, ListenerSet, Mesh
 * - `status.parents[].conditions[]`: HTTPRoute, GRPCRoute, TCPRoute, TLSRoute, UDPRoute, and
 *   XBackend until Gateway API v1.6
 * - `status.ancestors[].conditions[]`: BackendTLSPolicy, BackendTrafficPolicy and other
 *   policy resources, and XBackend since Gateway API v1.7
 *
 * ReferenceGrant has no status and is therefore not categorizable.
 *
 * Condition reasons are defined by the upstream Gateway API Go types
 * (sigs.k8s.io/gateway-api/apis/v1: gateway_types.go, gatewayclass_types.go,
 * shared_types.go, and the policy condition reasons). The reasons that
 * indicate transient/in-progress states (rather than a terminal failure) are
 * collected in `inProgressReasons` below:
 *
 * - GatewayClass `Accepted`: Accepted, InvalidParameters, Unsupported, Pending, Waiting
 * - Gateway `Accepted`: Accepted, Invalid, NoResources, Pending, UnsupportedAddress,
 *   ListenersNotValid
 * - Gateway `Programmed`: Programmed, Invalid, NoResources, Pending, AddressNotAssigned,
 *   AddressNotUsable
 * - Route `Accepted`: Accepted, NotAllowedByListeners, NoMatchingListenerHostname,
 *   NoMatchingParent, UnsupportedValue, Pending, GatewayNotProgrammed
 * - Route `ResolvedRefs`: ResolvedRefs, RefNotPermitted, InvalidKind, BackendNotFound,
 *   UnsupportedProtocol
 * - Policy `Accepted`: Accepted, Invalid, Pending
 */

export type GatewayApiStatusCategory = "Ready" | "NotReady" | "InProgress" | "Unknown";

/**
 * Condition reasons that represent a transient / in-progress state rather than a
 * terminal failure. When such a reason is present the resource is reported as
 * "In Progress" even if the corresponding condition status is `False`.
 */
const inProgressReasons = new Set<string>([
  "Pending",
  "Waiting",
  "Reconciling",
  "NotReconciled",
  "GatewayNotProgrammed",
]);

interface NormalizedCondition {
  type: string;
  status: string;
  reason: string;
}

function toRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : undefined;
}

function pushCondition(target: NormalizedCondition[], value: unknown): void {
  const condition = toRecord(value);
  if (!condition || typeof condition.status !== "string") {
    return;
  }
  target.push({
    type: typeof condition.type === "string" ? condition.type : "",
    status: condition.status,
    reason: typeof condition.reason === "string" ? condition.reason : "",
  });
}

function pushNestedConditions(target: NormalizedCondition[], entries: unknown): void {
  if (!Array.isArray(entries)) {
    return;
  }
  for (const entry of entries) {
    const entryRecord = toRecord(entry);
    if (entryRecord && Array.isArray(entryRecord.conditions)) {
      for (const nested of entryRecord.conditions) {
        pushCondition(target, nested);
      }
    }
  }
}

/**
 * The entries of a status that has one per parent or ancestor. No resource has
 * both lists; an XBackend has `ancestors` since Gateway API v1.7 and `parents`
 * until v1.6.
 */
export function getStatusEntries<A, P>(status: { ancestors?: A; parents?: P } | undefined): A | P | undefined {
  return status?.ancestors ?? status?.parents;
}

/**
 * Collects all conditions from a Gateway API resource status, regardless of
 * whether they live at the top level, under `parents[]`, or under
 * `ancestors[]`.
 */
function collectConditions(status: unknown): NormalizedCondition[] {
  const record = toRecord(status);
  if (!record) {
    return [];
  }

  const conditions: NormalizedCondition[] = [];

  // Top-level conditions (Gateway, GatewayClass, ListenerSet, Mesh).
  if (Array.isArray(record.conditions)) {
    for (const entry of record.conditions) {
      pushCondition(conditions, entry);
    }
  }

  // Route conditions live under each parent reference, policy conditions
  // under each ancestor reference.
  pushNestedConditions(conditions, getStatusEntries(record));

  return conditions;
}

function isInProgress(condition: NormalizedCondition): boolean {
  return condition.status === "Unknown" || inProgressReasons.has(condition.reason);
}

/**
 * Computes a coarse status category for any Gateway API resource based on its
 * conditions. Resources without conditions (not yet reconciled, or without a
 * status subresource such as ReferenceGrant) are reported as "Unknown".
 */
export function getStatusCategory(object: { status?: unknown }): GatewayApiStatusCategory {
  const conditions = collectConditions(object.status);

  if (conditions.length === 0) {
    return "Unknown";
  }

  if (conditions.some((condition) => condition.status === "False" && !inProgressReasons.has(condition.reason))) {
    return "NotReady";
  }

  if (conditions.some(isInProgress)) {
    return "InProgress";
  }

  if (conditions.every((condition) => condition.status === "True")) {
    return "Ready";
  }

  return "Unknown";
}

/**
 * Whether the status has a condition of the type, whatever its status is. A
 * condition that only newer releases define is shown only then: a controller of
 * an older release never reports it, and "Unknown" would promise that it will.
 */
export function hasCondition(object: { status?: unknown }, type: string): boolean {
  return collectConditions(object.status).some((condition) => condition.type === type);
}

export type ConditionStatus = "True" | "False" | "Unknown";

/**
 * The status of the condition of a type, for a badge or a sort. A condition
 * that is missing is `Unknown`, as nothing has reported it.
 *
 * An object with one set of conditions per parent or ancestor has the status
 * `True` when any of them reports it, otherwise `False` when any reports that,
 * and `Unknown` when none reports either.
 *
 * It reads the same conditions as `getStatusCategory`, so an object that the
 * Overview counts as "Unknown" is never `False`. It does not read their
 * reasons: a `False` with a transient reason, such as `Pending`, is `False`
 * here and "In Progress" on the Overview.
 */
export function getConditionStatus(object: { status?: unknown }, type: string): ConditionStatus {
  const statuses = collectConditions(object.status)
    .filter((condition) => condition.type === type)
    .map((condition) => condition.status);

  if (statuses.includes("True")) {
    return "True";
  }

  return statuses.includes("False") ? "False" : "Unknown";
}
