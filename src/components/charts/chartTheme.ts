import { TIERS, type TierKey } from '../../lib/tiers';

export type ChartType = 'dots' | 'counts';

export const CHART_TITLES: Record<ChartType, string> = {
  dots: 'Risk score per event',
  counts: 'Events over time',
};

/** Mark colour per tier. Clean is a recessive grey so flagged events stand out. */
export const tierFill = (k: TierKey) => (k === 'clean' ? 'var(--chart-clean)' : TIERS[k].bar);
