import { LoadErrors } from "./load-errors";
import { hasEveryListFailed } from "./load-lists";

import type { Renderer } from "@freelensapp/extensions";

export interface EventsHeaderCounts {
  /** The compact list of the Overview, which shows the first events only. */
  compact?: boolean;
  /** The number of events the list shows. */
  shown: number;
  /** The number of Gateway API events in the selected namespaces. */
  total: number;
  /**
   * The messages of the event store's `loadErrors`. The full list has them
   * in the host's own placeholder; the compact one shows them itself.
   */
  loadErrors?: readonly string[];
  /**
   * The number of lists of the event store's last load (`getListCount`). The
   * warning says that the events failed to load when every list failed, and
   * that they loaded in part otherwise, whether any Gateway API event was
   * among those read or not.
   */
  listCount?: number;
}

/**
 * The header of the events list. The compact list has the title alone, the
 * number of events it shows when that is not all of them, and a warning when
 * the events failed to load; the full list keeps the host's placeholders as
 * they are. From Freelens 2.2 the host's event store holds every event of the
 * selected namespaces and has no limit to show.
 *
 * The compact list replaces the host's `info` placeholder, which also holds
 * the host's warning of the store's `loadErrors`, so it shows them itself.
 */
export function customizeEventsHeader(
  placeholders: Renderer.Component.HeaderPlaceholders,
  { compact, shown, total, loadErrors = [], listCount = 1 }: EventsHeaderCounts,
): Renderer.Component.HeaderPlaceholders {
  const { title } = placeholders;

  if (!compact) {
    return placeholders;
  }

  if (shown === total && loadErrors.length === 0) {
    return { title };
  }

  return {
    title,
    info: (
      <>
        {shown !== total && <span>{`(${shown} of ${total})`}</span>}
        <LoadErrors errors={loadErrors}>
          {hasEveryListFailed(loadErrors.length, listCount) ? "Failed to load" : "Partly loaded"}
        </LoadErrors>
      </>
    ),
  };
}
