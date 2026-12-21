import { Common, Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { type GatewayApiStatusCategory, getStatusCategory } from "../api/k8s";
import { LoadErrors } from "../components/load-errors";
import styles from "./overview-status.module.scss";

import type React from "react";

import type { KindLoad } from "./overview-kinds";

const {
  Component: { StatusCard, StatusChart },
} = Renderer;

type StatusCardStatus = Renderer.Component.StatusCardStatus;

// The statuses in the order of the ring, the bar and the legend, from healthy
// to failing as in the host's overviews, in the status colors of the theme.
const statuses: ({ category: GatewayApiStatusCategory } & Omit<StatusCardStatus, "count">)[] = [
  { category: "Ready", label: "Ready", color: "var(--colorOk)", tone: "healthy" },
  { category: "InProgress", label: "In Progress", color: "var(--colorWarning)", tone: "neutral" },
  { category: "Unknown", label: "Unknown", color: "var(--colorVague)", tone: "neutral" },
  { category: "NotReady", label: "Not Ready", color: "var(--colorError)", tone: "failing" },
];

/**
 * The number of objects in each status. A status without objects is given with
 * a count of 0, which neither the chart nor the card shows: the chart keeps the
 * order in which it first got the statuses, so it gets all of them at once.
 */
export function getStatuses(objects: readonly { status?: unknown }[]): StatusCardStatus[] {
  const categories = objects.map(getStatusCategory);

  return statuses.map(({ category, ...status }) => ({
    ...status,
    count: categories.filter((other) => other === category).length,
  }));
}

export interface KindStatusProps {
  title: string;
  load: KindLoad<{ status?: unknown }>;
  /** Opens the list page of the kind. */
  onClick: () => void;
  /** The prefix of the test ids of the parts of the chart or the card. */
  "data-testid": string;
}

/**
 * A kind on the Overview, as a chart or a card by the overview style of the
 * preferences, with the warning of a load that failed. The title of the chart,
 * or the whole card, opens the list page of the kind.
 */
export const KindStatus = observer(({ title, load, onClick, "data-testid": testId }: KindStatusProps) => {
  const { objects, errors, failed, hidden } = load;

  if (hidden) return null;

  // Observable, so the kind changes its style with the preference.
  const Status = Common.App.Preferences.getOverviewStyle() === "cards" ? StatusCard : StatusChart;

  return (
    <div className={styles.kind}>
      <Status
        className={styles.status}
        title={title}
        statuses={getStatuses(objects)}
        // A kind without objects is shown only for the errors of its load, so
        // the default text, "None", would say more than is known.
        emptyText="None loaded"
        onClick={onClick}
        data-testid={testId}
      />
      <LoadErrors errors={errors}>{failed ? "Failed to load" : "Partly loaded"}</LoadErrors>
    </div>
  );
});

export interface KindStatusesProps {
  children: React.ReactNode;
}

/**
 * The grid of the kinds, as the host's workloads overview lays its own out: the
 * charts on a panel they share, and the cards, each a panel of its own, on the
 * background of the page.
 */
export const KindStatuses = observer(({ children }: KindStatusesProps) => (
  <div className={Common.App.Preferences.getOverviewStyle() === "cards" ? styles.cards : styles.charts}>{children}</div>
));
