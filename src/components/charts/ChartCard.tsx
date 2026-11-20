import { useId, useRef, useState, type ReactNode } from 'react';
import { useDismiss } from '../../hooks/useDismiss';
import { THRESHOLDS, TIERS } from '../../lib/tiers';
import { TIER_ORDER } from '../../lib/timeScale';
import { Check, ChevronDown } from '../Icons';
import { CHART_TITLES, tierFill, type ChartType } from './chartTheme';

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

/** Card for the Overview chart. Clicking the title switches between the two chart types. */
export function ChartCard({ type, onType, children, footer }: Props) {
  return (
    <div className="card chart">
      <div className="card__head">
        <h2 className="chart__title">
          <ChartTypeMenu type={type} onType={onType} />
        </h2>
        <div className="legend" aria-label="Legend">
          {TIER_ORDER.map((k) => (
            <span key={k}>
              <i className={type === 'dots' ? 'legend__dot' : undefined} style={{ background: tierFill(k) }} />
              {TIERS[k].label} ({RANGES[k]})
            </span>
          ))}
        </div>
      </div>
      {children}
      {footer && <div className="chart__footer">{footer}</div>}
    </div>
  );
}

function ChartTypeMenu({ type, onType }: { type: ChartType; onType: (t: ChartType) => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useDismiss(rootRef, open, (how) => {
    setOpen(false);
    if (how === 'escape') triggerRef.current?.focus();
  });

  const pick = (t: ChartType) => {
    onType(t);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="chart-type" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="chart-type__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title="Change chart type"
        onClick={() => setOpen((o) => !o)}
      >
        {CHART_TITLES[type]}
        <ChevronDown />
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label="Chart type" className="chart-type__menu">
          {(Object.keys(CHART_TITLES) as ChartType[]).map((t) => (
            <button
              key={t}
              type="button"
              role="menuitemradio"
              aria-checked={t === type}
              autoFocus={t === type}
              className={t === type ? 'range-pop__preset range-pop__preset--on' : 'range-pop__preset'}
              onClick={() => pick(t)}
            >
              <span className="stack stack--tight">
                <span>{CHART_TITLES[t]}</span>
                <span className="xsmall muted">{t === 'dots' ? 'Each event by time and score' : 'Event counts per period, by tier'}</span>
              </span>
              {t === type && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
