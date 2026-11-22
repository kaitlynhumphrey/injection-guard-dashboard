import { TIERS, type TierKey } from '../../../events/tiers';

export type ChartType = 'dots' | 'counts';

export const CHART_TITLES: Record<ChartType, string> = {
  dots: 'Risk score per event',
  counts: 'Events over time',
};

/** Short labels for the chart-type segmented control. */
export const CHART_TABS: Record<ChartType, string> = {
  dots: 'Dots',
  counts: 'Counts',
};

/** Mark colour per tier. Clean is a recessive grey so flagged events stand out. */
export const tierFill = (k: TierKey) => (k === 'clean' ? 'var(--chart-clean)' : TIERS[k].bar);

/** Plot height and the margins that hold the axis labels, shared by every chart. */
export const CHART_H = 240;
export const CHART_MARGIN = { top: 12, right: 12, bottom: 26, left: 36 };

/** A horizontal rule with its y-axis label. */
export interface YTick {
  /** Pixels from the top of the plot. */
  pos: number;
  label: number;
  kind: 'grid' | 'baseline' | 'threshold';
  /** Stroke colour, for thresholds. */
  color?: string;
}
