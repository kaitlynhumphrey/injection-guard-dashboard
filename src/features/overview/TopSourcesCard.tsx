import { useMemo } from 'react';
import { Link } from 'react-router';
import { TIERS } from '../../events/tiers';
import type { ScanEvent } from '../../events/types';
import { eventPath } from '../../shared/paths';
import { useTimeRangeSearch } from '../../shared/useSearchState';
import { tierFill } from './chart/chartTheme';
import { TIER_ORDER } from './chart/timeScale';
import { topSources, type SourceRow } from './topSources';

/** Flagged calls per host, file or tool, stacked by tier. Each row opens Events filtered to it. */
export function TopSourcesCard({ events }: { events: ScanEvent[] }) {
  const { rows, other } = useMemo(() => topSources(events), [events]);
  const rangeSearch = useTimeRangeSearch();
  const max = Math.max(1, ...rows.map((r) => r.total));

  const eventsLink = (label: string) => {
    const params = new URLSearchParams(rangeSearch);
    params.set('q', label);
    params.set('flagged', '1');
    return { pathname: eventPath('events'), search: `?${params}` };
  };

  return (
    <div className="card stack">
      <h2>Top Sources</h2>
      {rows.length === 0 ? (
        <div className="empty empty--sm">No flagged calls in this range.</div>
      ) : (
        <ul className="bar-list">
          {rows.map((r) => (
            <li key={r.label}>
              <Link to={eventsLink(r.label)} className="bar-row bar-row--link">
                <SourceBar row={r} label={r.label} max={max} />
              </Link>
            </li>
          ))}
          {other && (
            <li className="bar-row">
              <SourceBar row={other} label={`Other (${other.sources})`} max={max} plain />
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function SourceBar({ row, label, max, plain }: { row: SourceRow; label: string; max: number; plain?: boolean }) {
  const tiers = [...TIER_ORDER].reverse().filter((k) => row.counts[k]);
  return (
    <>
      <span className={`bar-row__label ellipsis${plain ? '' : ' mono'}`} title={label}>{label}</span>
      <span className="bar-row__track" aria-hidden>
        <span className="bar-row__stack" style={{ width: `${Math.min(1, row.total / max) * 100}%` }}>
          {tiers.map((k) => (
            <i key={k} style={{ flexGrow: row.counts[k], background: tierFill(k) }} title={`${TIERS[k].label}: ${row.counts[k]}`} />
          ))}
        </span>
      </span>
      <span className="bar-row__n">{row.total}</span>
      <span className="sr-only">: {tiers.map((k) => `${row.counts[k]} ${TIERS[k].label}`).join(', ')}</span>
    </>
  );
}
