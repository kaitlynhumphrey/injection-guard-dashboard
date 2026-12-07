import { useId, useRef, useState } from 'react';
import { tierOf } from '../../events/tiers';
import { topRule } from '../../events/status';
import { fmtEventTime, fmtUtc } from '../../events/format';
import type { ScanEvent } from '../../events/types';
import { Plus, Search, X } from '../../shared/ui/Icons';
import { revealElement } from '../../shared/scroll';
import { useDismiss } from '../../shared/ui/useDismiss';
import { ReviewedBy, StatusLabel, TierPill } from '../../events/EventBadges';
import { reviewerLabel, useReviewerEmails } from '../../events/data/useReviewers';
import { pageContaining, pageOf } from './paging';
import { FILTER_COLUMNS, NO_FILTERS, clearColumn, columnSummary, isColumnActive, type EventFilters, type ReviewerName } from './filters';
import { FilterPanel, type PanelView } from './FilterPanel';

interface Props {
  events: ScanEvent[]; // newest first, already filtered
  /** Every loaded event in the window, for the filter options. */
  windowEvents: ScanEvent[];
  /** Rows in the window, loaded or not. */
  windowTotal: number;
  filters: EventFilters;
  onFilters: (f: EventFilters) => void;
  reviewerName: ReviewerName;
  selectedId: string | null;
  onSelect: (id: string) => void;
  multiDay: boolean;
}

const PANEL_WIDTH = 300;

interface Panel {
  view: PanelView;
  /** Which button opened it: 'menu', 'head:<column>' or 'chip:<column>'. */
  opener: string;
  /** That button; the panel sits under it and focus returns to it. */
  trigger: HTMLElement;
  top: number;
  left: number;
}

export function EventsTable({ events, windowEvents, windowTotal, filters, onFilters, reviewerName, selectedId, onSelect, multiDay }: Props) {
  const reviewers = useReviewerEmails();
  const cardRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [panel, setPanel] = useState<Panel | null>(null);

  // The page resets whenever a filter changes. On first render it opens on the
  // page holding the selected event, so a link to an older event shows its row.
  const filterKey = JSON.stringify(filters);
  const [pager, setPager] = useState(() => ({ key: filterKey, page: pageContaining(events, selectedId) }));
  const { rows, page, pageCount, first, last, total } = pageOf(events, pager.key === filterKey ? pager.page : 0);
  const goTo = (p: number) => {
    setPager({ key: filterKey, page: p });
    revealElement('events-table', { block: 'start' });
  };

  const closePanel = (refocus: boolean) => {
    if (refocus) panel?.trigger.focus();
    setPanel(null);
  };
  // A press on another filter button is left to that button, which switches the panel.
  useDismiss(panelRef, panel !== null, (how, target) => {
    if (how === 'outside' && target?.closest('[data-filter-trigger]')) return;
    closePanel(how === 'escape');
  });

  /** Opens `view` under `trigger`, or closes the panel if that button already has it open. */
  const togglePanel = (view: PanelView, opener: string, trigger: HTMLElement) => {
    if (panel?.opener === opener) return closePanel(false);
    const card = cardRef.current?.getBoundingClientRect();
    const r = trigger.getBoundingClientRect();
    if (!card) return;
    const left = Math.max(8, Math.min(r.left - card.left, card.width - PANEL_WIDTH - 8));
    setPanel({ view, opener, trigger, top: r.bottom - card.top + 6, left });
  };
  const triggerProps = (opener: string) => ({
    'data-filter-trigger': '',
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': panel?.opener === opener,
    'aria-controls': panel?.opener === opener ? panelId : undefined,
  });

  const chips = FILTER_COLUMNS.filter((c) => isColumnActive(filters, c.key));
  const anyFilter = filters.flaggedOnly || chips.length > 0;
  const truncated = windowEvents.length < windowTotal;

  return (
    <div className="card table-card table-card--filters" id="events-table" ref={cardRef}>
      <div className="table-card__head">
        <h2>Scan Events</h2>
        <div className="table-card__tools">
          <label className="search">
            <Search />
            <span className="sr-only">Search all columns</span>
            <input
              type="search"
              placeholder="Search all columns"
              value={filters.q}
              onChange={(e) => onFilters({ ...filters, q: e.target.value })}
            />
          </label>
          <button
            type="button"
            className="btn btn--outline toggle-btn"
            aria-pressed={filters.flaggedOnly}
            title="Only events with a score above 0"
            onClick={() => onFilters({ ...filters, flaggedOnly: !filters.flaggedOnly })}
          >
            Flagged
          </button>
          <button
            type="button"
            className="btn btn--outline"
            {...triggerProps('menu')}
            onClick={(e) => togglePanel('menu', 'menu', e.currentTarget)}
          >
            <Plus />
            Filter
          </button>
        </div>
      </div>

      <div className="filter-chips">
        {!anyFilter && <span className="muted">No filters applied</span>}
        {filters.flaggedOnly && (
          <span className="chip">
            <span className="chip__label">Flagged</span>
            <button type="button" className="chip__remove" aria-label="Remove Flagged filter" onClick={() => onFilters({ ...filters, flaggedOnly: false })}>
              <X size={12} />
            </button>
          </span>
        )}
        {chips.map((c) => (
          <span key={c.key} className="chip">
            <button type="button" className="chip__edit" {...triggerProps(`chip:${c.key}`)} onClick={(e) => togglePanel(c.key, `chip:${c.key}`, e.currentTarget)}>
              <span className="chip__key">{c.label}:</span> {columnSummary(filters, c.key)}
            </button>
            <button type="button" className="chip__remove" aria-label={`Remove ${c.label} filter`} onClick={() => onFilters(clearColumn(filters, c.key))}>
              <X size={12} />
            </button>
          </span>
        ))}
        {anyFilter && (
          <button type="button" className="link-btn" onClick={() => onFilters({ ...NO_FILTERS, q: filters.q })}>
            Clear all
          </button>
        )}
      </div>

      <div className="table-scroll">
        <div className="table" role="table" aria-label="Scan events" aria-rowcount={total + 1}>
          <div className="table__row table__row--head" role="row" aria-rowindex={1}>
            <span role="columnheader">Time</span>
            {FILTER_COLUMNS.map((c) => (
              <span key={c.key} role="columnheader">
                <button
                  type="button"
                  className={isColumnActive(filters, c.key) ? 'th-btn th-btn--on' : 'th-btn'}
                  {...triggerProps(`head:${c.key}`)}
                  onClick={(e) => togglePanel(c.key, `head:${c.key}`, e.currentTarget)}
                >
                  {c.label}
                </button>
              </span>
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
      {(total > 0 || truncated) && (
        <nav className="table-card__foot" aria-label="Event pages">
          <span className="muted" aria-live="polite">
            {total > 0 ? `${first.toLocaleString()}–${last.toLocaleString()} of ${total.toLocaleString()} ${total === 1 ? 'match' : 'matches'}` : ''}
            {truncated && (
              <span className="table-card__limit">
                {' '}
                · filtering the newest {windowEvents.length.toLocaleString()} of {windowTotal.toLocaleString()} events in this range
              </span>
            )}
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

      {panel && (
        <FilterPanel
          view={panel.view}
          id={panelId}
          panelRef={panelRef}
          style={{ top: panel.top, left: panel.left, width: PANEL_WIDTH }}
          events={windowEvents}
          filters={filters}
          onFilters={onFilters}
          reviewerName={reviewerName}
          onView={(view) => setPanel({ ...panel, view })}
          onClose={() => closePanel(true)}
        />
      )}
    </div>
  );
}
