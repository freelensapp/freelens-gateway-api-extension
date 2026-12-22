import { Renderer } from "@freelensapp/extensions";
import styles from "./common.module.scss";

import type { HTTPRouteFilterType } from "../../api/k8s/http-route-v1";

const {
  Component: { Icon },
} = Renderer;

export interface FilterTitleProps {
  /** The index of the filter in its list, from 0. */
  index: number;
  /** The types of an HTTPRoute, which those of a GRPCRoute and a listener are among. */
  type: HTTPRouteFilterType;
}

// The title above the items of a filter, with its position, as the filters run
// in the order of their list. It is not the name of a `DrawerItem`: the column
// of the names is too narrow for a type such as `ResponseHeaderModifier` in an
// item inside another one, and breaks it within the word.
export function FilterTitle({ index, type }: FilterTitleProps) {
  return (
    <div className={styles.title}>
      <Icon small material="filter_list" />
      <span>{`Filter ${index + 1}: ${type}`}</span>
    </div>
  );
}
