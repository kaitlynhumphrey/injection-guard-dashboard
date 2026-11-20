import type { ReactNode, SVGProps } from 'react';
import type { ChartSize } from '../../hooks/useChartSize';
import type { XTick } from '../../lib/timeScale';
import { CHART_H, CHART_MARGIN, type YTick } from './chartTheme';

const RULE_CLASS: Record<YTick['kind'], string> = {
  grid: 'chart-grid',
  baseline: 'chart-baseline',
  threshold: 'chart-threshold',
};

interface Props {
  size: ChartSize;
  /** Accessible name, including how to use the keyboard. */
  label: string;
  yTicks: YTick[];
  xTicks: XTick[];
  /** Pointer and keyboard handlers for the plot. */
  svgProps?: Omit<SVGProps<SVGSVGElement>, 'width' | 'height' | 'ref' | 'role' | 'tabIndex' | 'aria-label'>;
  /** Drawn over the gridlines but under the marks (e.g. the not-loaded shading). */
  background?: ReactNode;
  /** HTML layered over the plot, e.g. the tooltip. */
  overlay?: ReactNode;
  /** Text announced to screen readers when the active item changes. */
  announce: string;
  /** The marks, in plot coordinates. */
  children: ReactNode;
}

/** The shared chart scaffold: focusable SVG, gridlines with y labels, time labels, tooltip layer. */
export function ChartFrame({ size, label, yTicks, xTicks, svgProps, background, overlay, announce, children }: Props) {
  const { ref, width, plotW, plotH } = size;
  return (
    <div ref={ref} className="chart-plot">
      {width > 0 && (
        <svg width={width} height={CHART_H} className="chart-svg" role="group" tabIndex={0} aria-label={label} {...svgProps}>
          <g transform={`translate(${CHART_MARGIN.left},${CHART_MARGIN.top})`}>
            {yTicks.map((t) => (
              <g key={t.label}>
                <line x1={0} x2={plotW} y1={t.pos} y2={t.pos} className={RULE_CLASS[t.kind]} style={t.color ? { stroke: t.color } : undefined} />
                <text x={-8} y={t.pos} className="chart-label" textAnchor="end" dominantBaseline="middle">{t.label}</text>
              </g>
            ))}
            {background}
            {xTicks.map((t) => (
              <text key={t.key} x={t.pos} y={plotH + 18} className="chart-label" textAnchor="middle">{t.label}</text>
            ))}
            {children}
          </g>
        </svg>
      )}
      {overlay}
      <div className="sr-only" aria-live="polite">{announce}</div>
    </div>
  );
}
