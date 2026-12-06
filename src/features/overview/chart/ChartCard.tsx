import type { ReactNode } from 'react';
import { THRESHOLDS, TIERS } from '../../../events/tiers';
import { TIER_ORDER } from './timeScale';
import { tierFill } from './chartTheme';

/** Flagged calls only, so the lowest tier starts at 1. */
const RANGES: Record<string, string> = {
  clean: `1–${THRESHOLDS.ask - 1}`,
  ask: `${THRESHOLDS.ask}–${THRESHOLDS.critical - 1}`,
  critical: `${THRESHOLDS.critical}–${THRESHOLDS.block - 1}`,
  blocked: `${THRESHOLDS.block}+`,
};

interface Props {
  /** The plot, or an empty state. */
  children: ReactNode;
  /** Rendered at the bottom of the card, e.g. the selected column's events. */
  footer?: ReactNode;
}

/** Card for the Overview activity chart, with the tier legend in its header. */
export function ChartCard({ children, footer }: Props) {
  return (
    <div className="card chart">
      <div className="card__head">
        <h2 className="chart__title">Activity</h2>
        <div className="legend" aria-label="Legend">
          {TIER_ORDER.map((k) => (
            <span key={k}>
              <i style={{ background: tierFill(k) }} />
              {TIERS[k].label} <span className="legend__range">{RANGES[k]}</span>
            </span>
          ))}
        </div>
      </div>
      {children}
      {footer && <div className="chart__footer">{footer}</div>}
    </div>
  );
}
