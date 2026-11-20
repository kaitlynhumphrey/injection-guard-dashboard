import type { ReactNode } from 'react';

/**
 * Tooltip anchored at (x, y) inside a position:relative chart wrapper of width `width`.
 * Flips its alignment near the side edges, and opens below the point near the top.
 */
export function ChartTooltip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const align = x < 110 ? 'left' : x > width - 110 ? 'right' : 'center';
  // Near the top of the plot there's no room above, so open below the point instead of over the legend.
  const below = y < 96;
  return (
    <div className={`chart-tip chart-tip--${align}${below ? ' chart-tip--below' : ''}`} style={{ left: x, top: y }} aria-hidden="true">
      {children}
    </div>
  );
}
