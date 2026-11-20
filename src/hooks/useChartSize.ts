import { CHART_H, CHART_MARGIN } from '../components/charts/chartTheme';
import { useElementWidth } from './useElementWidth';

/** Measures the chart's container and derives the plot area inside the margins. */
export function useChartSize() {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  return {
    ref,
    width,
    plotW: Math.max(0, width - CHART_MARGIN.left - CHART_MARGIN.right),
    plotH: CHART_H - CHART_MARGIN.top - CHART_MARGIN.bottom,
  };
}

export type ChartSize = ReturnType<typeof useChartSize>;
