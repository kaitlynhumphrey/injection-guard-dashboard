import type { ReactNode } from 'react';
import { fmtAgo, fmtDateTime } from '../../events/format';
import { topRule } from '../../events/status';
import type { ScanEvent } from '../../events/types';
import { ReviewDecision } from '../../events/ReviewDecision';
import { ScoreGauge, SignalBreakdown, SourceUrl } from '../../events/EventParts';
import { ChevronDown } from '../../shared/ui/Icons';
import { ScoreBadge, TierPill } from '../../events/EventBadges';

interface Props {
  queue: ScanEvent[]; // oldest first
  loading: boolean;
  error: Error | null;
  /** The one open entry, or null when all are collapsed. */
  expandedId: string | null;
  onToggle: (id: string) => void;
}

/** Column names, matching the Events table where the field is the same. */
const COLUMNS = ['Score', 'Source', 'Tool', 'Agent', 'Top Rule', 'Time', 'Tier'];

export function ReviewQueue({ queue, loading, error, expandedId, onToggle }: Props) {
  return (
    <section aria-labelledby="queue-title" className="card queue">
      <div className="card__head">
        <h2 id="queue-title">
          Review Queue <span className="count">{queue.length}</span>
        </h2>
      </div>

      {error && <div role="alert" className="notice notice--error">Couldn't load the queue: {error.message}</div>}
      {loading && <div className="empty empty--sm">Loading queue…</div>}
      {!loading && !error && queue.length === 0 && (
        <div className="empty empty--sm">Nothing waiting for review.</div>
      )}

      {queue.length > 0 && (
        // Visual only: each row also carries its labels as text for screen readers and narrow screens.
        <div className="qgrid queue__columns" aria-hidden>
          {COLUMNS.map((c) => <span key={c}>{c}</span>)}
        </div>
      )}

      <div className="queue__list">
        {queue.map((e) => {
          const open = e.id === expandedId;
          const bodyId = `qitem-body-${e.id}`;
          return (
            <article key={e.id} className={open ? 'qitem qitem--on' : 'qitem'}>
              <button
                type="button"
                className="qgrid qitem__head"
                onClick={() => onToggle(e.id)}
                aria-expanded={open}
                aria-controls={bodyId}
              >
                <span><span className="sr-only">Score </span><ScoreBadge score={e.score} /></span>
                <span className="mono medium break"><span className="sr-only">Source </span>{e.sourceLabel}</span>
                <span className="qitem__meta">
                  <Cell label="Tool"><span className="mono">{e.tool}</span></Cell>
                  <Cell label="Agent"><span className="mono">{e.agent ?? '—'}</span></Cell>
                  <Cell label="Top Rule"><span className="mono">{topRule(e)}</span></Cell>
                  <Cell label="Time">
                    <time dateTime={e.at.toISOString()} title={fmtDateTime(e.at)}>{fmtAgo(e.at)}</time>
                  </Cell>
                </span>
                <span><span className="sr-only">Tier </span><TierPill score={e.score} /></span>
                <span className={open ? 'qitem__cue qitem__cue--open' : 'qitem__cue'} aria-hidden>
                  {!open && 'Review'}
                  <span className="qitem__chevron"><ChevronDown /></span>
                </span>
              </button>
              {e.ruleDescription && <p className="small muted-dark qitem__desc">{e.ruleDescription}</p>}
              {open && (
                <div id={bodyId} className="qitem__body">
                  <SourceUrl event={e} />
                  <ScoreGauge score={e.score} />
                  {/* Content first, then the decision, then the details. Buttons only appear
                      once the item is open, so nothing is decided unread. */}
                  <ReviewDecision event={e} />
                  <SignalBreakdown event={e} grid />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** One labelled value. The label is shown only on narrow screens, where the header row is hidden. */
function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="qitem__cell">
      <span className="qitem__label">{label} </span>
      {children}
    </span>
  );
}
