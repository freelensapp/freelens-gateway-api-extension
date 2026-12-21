import { Renderer } from "@freelensapp/extensions";
import { getConditionStatus } from "../api/k8s/statuses";

const {
  Component: { Badge, BadgeBoolean },
} = Renderer;

export interface ConditionBadgeProps {
  object: { status?: unknown };
  /** The type of the condition, such as `"Accepted"`. */
  type: string;
}

/**
 * The status of a condition of an object: the host's badge for `True` and
 * `False`, and a neutral one with the text "Unknown" for a condition that
 * nothing has reported, which the host's badge would show as `-`.
 */
export function ConditionBadge({ object, type }: ConditionBadgeProps) {
  const status = getConditionStatus(object, type);

  return status === "Unknown" ? <Badge label="Unknown" /> : <BadgeBoolean value={status === "True"} />;
}
