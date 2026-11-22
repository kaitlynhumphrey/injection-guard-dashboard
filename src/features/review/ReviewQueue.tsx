import { fmtAgo, fmtDateTime } from '../../events/format';
import { topRule } from '../../events/tiers';
import type { ScanEvent } from '../../events/types';
import type { Notice } from '../../events/DecisionButtons';
import { ReviewDecision } from '../../events/ReviewDecision';
import { EventBody, ScoreGauge, SourceUrl } from '../../events/EventParts';
import { ChevronDown } from '../../shared/ui/Icons';
import { ScoreBadge, TierPill } from '../../events/TierPill';

interface Props {
  queue: ScanEvent[]; // oldest first
  loading: boolean;
  error: Error | null;
  userId: string | null;
  onNotice: (n: Notice) => void;
  /** The one open entry, or null when all are collapsed. */
  expandedId: string | null;
  onToggle: (id: string) => void;
}

export function ReviewQueue({ queue, loading, error, userId, onNotice, expandedId, onToggle }: Props) {
  return (
    <section aria-labelledby="queue-title" className="card queue">
      <div className="card__head">
        <h2 id="queue-title">
          Review Queue <span className="count">{queue.length}</span>
        </h2>
        <span className="muted">
          Flagged calls nobody answered in chat within 10 minutes. They wait here with no time limit.
        </span>
      </div>

      {error && <div role="alert" className="notice notice--error">Couldn't load the queue: {error.message}</div>}
      {loading && <div className="empty empty--sm">Loading queue…</div>}
      {!loading && !error && queue.length === 0 && (
        <div className="empty empty--sm">Nothing waiting for review.</div>
      )}

      <div className="queue__list">
        {queue.map((e) => {
          const open = e.id === expandedId;
          const bodyId = `qitem-body-${e.id}`;
          return (
            <article key={e.id} className={open ? 'qitem qitem--on' : 'qitem'}>
              <button
                type="button"
                className="qitem__head"
                onClick={() => onToggle(e.id)}
                aria-expanded={open}
                aria-controls={bodyId}
                aria-label={`${open ? 'Hide' : 'Review'} ${e.sourceLabel}`}
              >
                <ScoreBadge score={e.score} />
                <span className="stack stack--tight qitem__title">
                  <span className="mono medium break">{e.sourceLabel}</span>
                  <span className="muted">
                    <span className="mono">{e.tool}</span>
                    {e.agent && <> · agent <span className="mono">{e.agent}</span></>} · <span className="mono">{topRule(e)}</span>
                    {' · '}
                    <time dateTime={e.at.toISOString()} title={fmtDateTime(e.at)}>waiting since {fmtAgo(e.at)}</time>
                  </span>
                </span>
                <TierPill score={e.score} />
                <span className={open ? 'qitem__cue qitem__cue--open' : 'qitem__cue'} aria-hidden>
                  {!open && 'Review'}
                  <span className="qitem__chevron"><ChevronDown /></span>
                </span>
              </button>
              {e.ruleDescription && <p className="small muted-dark">{e.ruleDescription}</p>}
              {open && (
                <div id={bodyId} className="qitem__body">
                  <SourceUrl event={e} />
                  <ScoreGauge score={e.score} />
                  {/* Content first, then the decision, then the details. Buttons only appear
                      once the item is open, so nothing is decided unread. */}
                  <ReviewDecision event={e} userId={userId} onNotice={onNotice} />
                  <EventBody event={e} layout="columns" content={false} />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
