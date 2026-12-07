import { TIERS, type TierKey } from '../../../events/tiers';

/** Mark colour per tier. Clean (scores 1–29 on the activity chart) is the Allowed green. */
export const tierFill = (k: TierKey) => TIERS[k].bar;

/** Bounds for the chart's height, which otherwise fills the first screen (useChartSize), and the margins that hold the axis labels. */
export const CHART_MIN_H = 280;
export const CHART_MAX_H = 640;
export const CHART_MARGIN = { top: 10, right: 12, bottom: 26, left: 36 };

/** A horizontal rule with its y-axis label. */
export interface YTick {
  /** Pixels from the top of the plot. */
  pos: number;
  label: number;
  kind: 'grid' | 'baseline';
}
