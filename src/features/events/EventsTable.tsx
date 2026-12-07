import { useState } from 'react';
import { tierOf } from '../../events/tiers';
import { topRule } from '../../events/status';
import { fmtEventTime, fmtUtc } from '../../events/format';
import type { ScanEvent } from '../../events/types';
import { Search } from '../../shared/ui/Icons';
import { revealElement } from '../../shared/scroll';
import { ReviewedBy, StatusLabel, TierPill } from '../../events/EventBadges';
import { reviewerLabel, useReviewerEmails } from '../../events/data/useReviewers';
import { pageContaining, pageOf } from './paging';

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

const COLUMNS = ['Time', 'Source', 'Tool', 'Top Rule', 'Score', 'Tier', 'Status'];

export function EventsTable({ events, query, onQuery, flaggedOnly, onFlaggedOnly, selectedId, onSelect, multiDay }: Props) {
  const reviewers = useReviewerEmails();

  // The page resets whenever the search or "Flagged only" changes. On first render it opens on the
  // page holding the selected event, so a link to an older event shows its row.
  const filterKey = `${flaggedOnly}|${query}`;
  const [pager, setPager] = useState(() => ({ key: filterKey, page: pageContaining(events, selectedId) }));
  const { rows, page, pageCount, first, last, total } = pageOf(events, pager.key === filterKey ? pager.page : 0);
  const goTo = (p: number) => {
    setPager({ key: filterKey, page: p });
    revealElement('events-table', { block: 'start' });
  };

  return (
    <div className="card table-card" id="events-table">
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
        <div className="table" role="table" aria-label="Scan events" aria-rowcount={total + 1}>
          <div className="table__row table__row--head" role="row" aria-rowindex={1}>
            {COLUMNS.map((h) => (
              <span key={h} role="columnheader">{h}</span>
            ))}
          </div>
          {total === 0 && <div className="empty">No matching events.</div>}
          {rows.map((e, i) => {
            const on = e.id === selectedId;
            return (
              // A plain table row for screen readers. The Source cell holds the row's one real button
              // (keyboard and screen reader users select with it); its clicks bubble up to the row's
              // handler, which also lets a mouse click anywhere on the row select it.
              <div
                key={e.id}
                role="row"
                aria-rowindex={first + i + 1}
                className={on ? 'table__row table__row--on' : 'table__row'}
                onClick={() => onSelect(e.id)}
              >
                <span role="cell" className="mono muted-dark" title={fmtUtc(e.at)}>{fmtEventTime(e.at, multiDay)}</span>
                <span role="cell" className="table__source">
                  <button
                    type="button"
                    className={e.sourceUrl ? 'table__select mono medium' : 'table__select mono muted-dark'}
                    title={e.sourceUrl ?? undefined}
                    aria-pressed={on}
                  >
                    {e.sourceLabel}
                  </button>
                </span>
                <span role="cell" className="mono muted-dark ellipsis">{e.tool}</span>
                <span role="cell" className="mono">{topRule(e)}</span>
                <span role="cell" className="score">
                  <span className="score__n">{e.score}</span>
                  <span className="meter meter--mini" aria-hidden="true">
                    <span className="meter__fill" style={{ width: `${e.score}%`, background: tierOf(e.score).bar }} />
                  </span>
                </span>
                <span role="cell"><TierPill score={e.score} /></span>
                <span role="cell" className="status-cell">
                  <StatusLabel event={e} />
                  {e.reviewedBy && <ReviewedBy label={reviewerLabel(e.reviewedBy, reviewers)} at={e.reviewedAt} />}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      {total > 0 && (
        <nav className="table-card__foot" aria-label="Event pages">
          <span className="muted" aria-live="polite">
            {first.toLocaleString()}–{last.toLocaleString()} of {total.toLocaleString()} events
          </span>
          {pageCount > 1 && (
            <div className="pager">
              <button type="button" className="btn btn--outline btn--sm" disabled={page === 0} onClick={() => goTo(page - 1)}>
                Previous
              </button>
              <span className="muted">
                Page {page + 1} of {pageCount}
              </span>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                disabled={page >= pageCount - 1}
                onClick={() => goTo(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </nav>
      )}
    </div>
  );
}
