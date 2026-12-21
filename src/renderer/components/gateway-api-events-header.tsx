import type { Renderer } from "@freelensapp/extensions";

export interface EventsHeaderCounts {
  /** The compact list of the Overview, which shows the first events only. */
  compact?: boolean;
  /** The number of events the list shows. */
  shown: number;
  /** The number of Gateway API events in the selected namespaces. */
  total: number;
}

/**
 * The header of the events list. The compact list has the title alone, and the
 * number of events it shows when that is not all of them; the full list keeps
 * the host's placeholders as they are. From Freelens 2.2 the host's event store
 * holds every event of the selected namespaces and has no limit to show.
 */
export function customizeEventsHeader(
  placeholders: Renderer.Component.HeaderPlaceholders,
  { compact, shown, total }: EventsHeaderCounts,
): Renderer.Component.HeaderPlaceholders {
  const { title } = placeholders;

  if (!compact) {
    return placeholders;
  }

  if (shown === total) {
    return { title };
  }

  return { title, info: <span>{`(${shown} of ${total})`}</span> };
}
