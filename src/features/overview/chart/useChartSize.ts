import { useEffect, useState } from 'react';
import { CHART_MARGIN, CHART_MAX_H, CHART_MIN_H } from './chartTheme';
import { useElementWidth } from '../../../shared/ui/useElementWidth';

/** Room left under the plot when the page is scrolled to the top: the card's padding plus a little air. */
const BOTTOM_SPACE = 56;

/**
 * Measures the chart's container and derives the plot area inside the margins. The height fills
 * the window below the chart's top edge (with the page scrolled to the top), within
 * CHART_MIN_H..CHART_MAX_H, so the chart ends near the bottom of the first screen.
 */
export function useChartSize() {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [height, setHeight] = useState(CHART_MIN_H);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      setHeight(Math.round(Math.min(CHART_MAX_H, Math.max(CHART_MIN_H, window.innerHeight - top - BOTTOM_SPACE))));
    };
    // Fires once on observe, then whenever the layout above or around the chart reflows.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(document.body);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref]);

  return {
    ref,
    width,
    height,
    plotW: Math.max(0, width - CHART_MARGIN.left - CHART_MARGIN.right),
    plotH: height - CHART_MARGIN.top - CHART_MARGIN.bottom,
  };
}

export type ChartSize = ReturnType<typeof useChartSize>;
