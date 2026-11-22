import { tierOf } from '../../events/tiers';
import { topRule } from '../../events/status';
import { fmtEventTime, fmtUtc } from '../../events/format';
import type { ScanEvent } from '../../events/types';
import { Search } from '../../shared/ui/Icons';
import { ReviewedBy, StatusLabel, TierPill } from '../../events/EventBadges';
import { reviewerLabel, useReviewerEmails } from '../../events/data/useReviewers';

interface Props {
  events: ScanEvent[]; // newest first, already filtered
  query: string;
  onQuery: (q: string) => void;
  flaggedOnly: boolean;
  onFlaggedOnly: (v: boolean) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  multiDay: boolean;
}

export function EventsTable({ events, query, onQuery, flaggedOnly, onFlaggedOnly, selectedId, onSelect, multiDay }: Props) {
  const reviewers = useReviewerEmails();
  return (
    <div className="card table-card">
      <div className="table-card__head">
        <h2>Scan Events</h2>
        <div className="table-card__tools">
          <label className="check">
            <input type="checkbox" checked={flaggedOnly} onChange={(e) => onFlaggedOnly(e.target.checked)} />
            Flagged Only
          </label>
          <label className="search">
            <Search />
            <span className="sr-only">Search events</span>
            <input
              type="search"
              placeholder="Search source, tool or rule"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
            />
          </label>
        </div>
      </div>
      <div className="table-scroll">
        <div className="table" role="table" aria-label="Scan events">
          <div className="table__row table__row--head" role="row">
            {['Time', 'Source', 'Tool', 'Top Rule', 'Score', 'Tier', 'Status'].map((h) => (
              <span key={h} role="columnheader">{h}</span>
            ))}
          </div>
          {events.length === 0 && <div className="empty">No matching events.</div>}
          {events.map((e) => {
            const on = e.id === selectedId;
            return (
              <button
                type="button"
                key={e.id}
                className={on ? 'table__row table__row--on' : 'table__row'}
                onClick={() => onSelect(e.id)}
                aria-pressed={on}
              >
                <span className="mono muted-dark" title={fmtUtc(e.at)}>{fmtEventTime(e.at, multiDay)}</span>
                <span className={e.sourceUrl ? 'mono medium ellipsis' : 'mono ellipsis muted-dark'} title={e.sourceUrl ?? undefined}>
                  {e.sourceLabel}
                </span>
                <span className="mono muted-dark ellipsis">{e.tool}</span>
                <span className="mono">{topRule(e)}</span>
                <span className="score">
                  <span className="score__n">{e.score}</span>
                  <span className="meter meter--mini">
                    <span className="meter__fill" style={{ width: `${e.score}%`, background: tierOf(e.score).bar }} />
                  </span>
                </span>
                <span><TierPill score={e.score} /></span>
                <span className="status-cell">
                  <StatusLabel event={e} />
                  {e.reviewedBy && <ReviewedBy label={reviewerLabel(e.reviewedBy, reviewers)} at={e.reviewedAt} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
