import type { ReactNode } from 'react';
import { THRESHOLDS, TIERS, tierOf } from '../lib/tiers';
import { fmtEventTime, fmtTimeShort } from '../lib/format';
import type { ScanEvent } from '../lib/types';

const MAX_BARS = 40;

interface Props {
  events: ScanEvent[]; // oldest first
  selectedId: string | null;
  onSelect: (id: string) => void;
  multiDay: boolean;
  /** Rendered at the bottom of the card, e.g. the selected event's details. */
  footer?: ReactNode;
}

export function RiskChart({ events, selectedId, onSelect, multiDay, footer }: Props) {
  const shown = events.slice(-MAX_BARS);

  return (
    <div className="card chart">
      <div className="card__head">
        <h2>Risk score per event</h2>
        <div className="legend">
          <span><i style={{ background: TIERS.ask.bar }} />Ask ({THRESHOLDS.ask} to {THRESHOLDS.critical - 1})</span>
          <span><i style={{ background: TIERS.critical.bar }} />Ask, critical ({THRESHOLDS.critical} to {THRESHOLDS.block - 1})</span>
          <span><i style={{ background: TIERS.blocked.bar }} />Block ({THRESHOLDS.block}+)</span>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="empty">No events in this range.</div>
      ) : (
        <>
          <div className="chart__body">
            <div className="chart__axis mono" aria-hidden="true">
              {[100, THRESHOLDS.block, THRESHOLDS.critical, THRESHOLDS.ask, 0].map((v) => (
                <span key={v} style={{ bottom: `${v}%` }}>{v}</span>
              ))}
            </div>
            <div className="chart__plot">
              <div className="chart__line" style={{ bottom: `${THRESHOLDS.block}%`, borderColor: TIERS.blocked.bar }} />
              <div className="chart__line" style={{ bottom: `${THRESHOLDS.critical}%`, borderColor: TIERS.critical.bar }} />
              <div className="chart__line" style={{ bottom: `${THRESHOLDS.ask}%`, borderColor: TIERS.ask.bar }} />
              <div className="chart__bars">
                {shown.map((e) => {
                  const t = tierOf(e.score);
                  const on = e.id === selectedId;
                  return (
                    <button
                      type="button"
                      key={e.id}
                      className={on ? 'bar bar--on' : 'bar'}
                      onClick={() => onSelect(e.id)}
                      aria-label={`${e.sourceLabel} at ${fmtEventTime(e.at, multiDay)}, score ${e.score}, ${t.label}`}
                      aria-pressed={on}
                    >
                      <span className="bar__value mono">{e.score}</span>
                      <span className="bar__fill" style={{ height: `${e.score}%`, background: t.bar }} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="chart__x mono" aria-hidden="true">
            {shown.map((e) => (
              <span key={e.id}>{fmtTimeShort(e.at)}</span>
            ))}
          </div>
          {events.length > MAX_BARS && (
            <div className="kpi__note">Showing the latest {MAX_BARS} of {events.length} events.</div>
          )}
        </>
      )}
      {footer && <div className="chart__footer">{footer}</div>}
    </div>
  );
}
