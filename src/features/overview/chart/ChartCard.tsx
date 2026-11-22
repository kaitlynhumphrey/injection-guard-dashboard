import type { ReactNode } from 'react';
import { THRESHOLDS, TIERS } from '../../../events/tiers';
import { TIER_ORDER } from './timeScale';
import { CHART_TABS, CHART_TITLES, tierFill, type ChartType } from './chartTheme';

const RANGES: Record<string, string> = {
  clean: `0 to ${THRESHOLDS.ask - 1}`,
  ask: `${THRESHOLDS.ask} to ${THRESHOLDS.critical - 1}`,
  critical: `${THRESHOLDS.critical} to ${THRESHOLDS.block - 1}`,
  blocked: `${THRESHOLDS.block}+`,
};

interface Props {
  type: ChartType;
  onType: (t: ChartType) => void;
  /** The plot, or an empty state. */
  children: ReactNode;
  /** Rendered at the bottom of the card, e.g. the selected event's details. */
  footer?: ReactNode;
}

/** Card for the Overview chart, with a segmented control to switch between the two chart types. */
export function ChartCard({ type, onType, children, footer }: Props) {
  return (
    <div className="card chart">
      <div className="card__head">
        <h2 className="chart__title">{CHART_TITLES[type]}</h2>
        <div className="seg" role="group" aria-label="Chart type">
          {(Object.keys(CHART_TABS) as ChartType[]).map((t) => (
            <button
              key={t}
              type="button"
              className="seg__btn"
              aria-pressed={t === type}
              title={CHART_TITLES[t]}
              onClick={() => onType(t)}
            >
              {CHART_TABS[t]}
            </button>
          ))}
        </div>
      </div>
      <div className="legend" aria-label="Legend">
        {TIER_ORDER.map((k) => (
          <span key={k}>
            <i className={type === 'dots' ? 'legend__dot' : undefined} style={{ background: tierFill(k) }} />
            {TIERS[k].label} ({RANGES[k]})
          </span>
        ))}
      </div>
      {children}
      {footer && <div className="chart__footer">{footer}</div>}
    </div>
  );
}
