import { THRESHOLDS, TIERS, tierOf } from './tiers';
import { fmtDateTime } from './format';
import type { ScanEvent } from './types';
import { reviewerLabel, useReviewerEmails } from './data/useReviewers';

/** Pieces of the event detail view, shared by EventDetail and the expandable review queue. */

const RESOLUTION_LABEL: Record<string, string> = {
  'allow-once': 'allow once',
  'allow-always': 'allow always',
  deny: 'deny',
  timeout: 'prompt expired',
  cancelled: 'cancelled (agent run stopped)',
};

export function ScoreGauge({ score }: { score: number }) {
  return (
    <div className="gauge" role="img" aria-label={`Score ${score} of 100`}>
      <div className="gauge__fill" style={{ width: `${score}%`, background: tierOf(score).bar }} />
      <div className="gauge__tick" style={{ left: `${THRESHOLDS.ask}%`, background: TIERS.ask.bar }} />
      <div className="gauge__tick" style={{ left: `${THRESHOLDS.critical}%`, background: TIERS.critical.bar }} />
      <div className="gauge__tick" style={{ left: `${THRESHOLDS.block}%`, background: TIERS.blocked.bar }} />
    </div>
  );
}

/**
 * The scanned text (untrusted: rendered as plain text only). Argument scans have no source URL
 * and are labelled as arguments. `tall` gives it more room where a reviewer is about to decide.
 */
export function ScannedContent({ event, tall = false }: { event: ScanEvent; tall?: boolean }) {
  const label = event.sourceUrl ? 'Scanned Content' : 'Scanned Arguments';
  return (
    <div className="stack stack--tight">
      <div className="strong small">
        {label} <span className="muted xsmall">(untrusted, first 500 chars)</span>
      </div>
      {event.payload ? (
        <pre className={tall ? 'payload payload--tall' : 'payload'}>{event.payload}</pre>
      ) : (
        <div className="payload-empty">No content was captured for this call.</div>
      )}
    </div>
  );
}

export function SignalBreakdown({ event }: { event: ScanEvent }) {
  return (
    <div className="stack stack--sm">
      <div className="strong small">Score Breakdown</div>
      {event.signals.length === 0 && <div className="muted">No signals fired.</div>}
      {event.signals.map((sg, i) => (
        <div key={`${sg.id}-${i}`} className="breakdown">
          <div className="breakdown__row">
            <span className="mono strong">{sg.id}</span>
            <span className="mono strong accent">+{sg.points}</span>
          </div>
          <div className="muted-dark small break-word">{sg.description}</div>
          <div className="muted xsmall">{sg.kind}{sg.category && ` · ${sg.category}`} · origin {sg.origin}</div>
        </div>
      ))}
    </div>
  );
}

export function EventFacts({ event }: { event: ScanEvent }) {
  const reviewers = useReviewerEmails();
  return (
    <div className="facts">
      <div><span className="muted">Tool</span><span className="mono">{event.tool}</span></div>
      <div><span className="muted">Agent</span><span className="mono">{event.agent ?? '—'}</span></div>
      <div><span className="muted">Hook</span><span className="mono">{event.hook}</span></div>
      <div><span className="muted">Outcome</span><span className="mono">{event.outcome}</span></div>
      {event.resolution && (
        <div><span className="muted">Resolution</span><span>{RESOLUTION_LABEL[event.resolution] ?? event.resolution}</span></div>
      )}
      {event.resolvedAt && <div><span className="muted">Decided</span><span>{fmtDateTime(event.resolvedAt)}</span></div>}
      {event.reviewedBy && (
        <div><span className="muted">Reviewed By</span><span className="break">{reviewerLabel(event.reviewedBy, reviewers)}</span></div>
      )}
      {event.reviewedAt && <div><span className="muted">Reviewed</span><span>{fmtDateTime(event.reviewedAt)}</span></div>}
      {event.wokenAt && <div><span className="muted">Agent Told</span><span>{fmtDateTime(event.wokenAt)}</span></div>}
      {event.consumedAt && <div><span className="muted">Approval Used</span><span>{fmtDateTime(event.consumedAt)}</span></div>}
      {event.toolCallId && <div><span className="muted">Tool Call ID</span><span className="mono break">{event.toolCallId}</span></div>}
    </div>
  );
}

/** What the event's queue state means for the reviewer, or nothing. */
export function StatusNote({ event }: { event: ScanEvent }) {
  const text = (() => {
    switch (event.queueState) {
      case 'prompting':
        return 'A chat prompt is open in OpenClaw right now, so it can’t be decided here. It moves to the review queue if nobody answers in chat within 10 minutes.';
      case 'approved':
        return event.wokenAt
          ? 'Reviewer approved. The agent has been told and can repeat the call once.'
          : 'Reviewer approved. The plugin will tell the agent within about 20 seconds.';
      case 'denied':
        return event.wokenAt
          ? 'Reviewer denied. The agent has been told not to retry.'
          : 'Reviewer denied. The plugin will tell the agent within about 20 seconds.';
      case 'consumed':
        return 'Approved by a reviewer, and the call ran.';
      case 'answered':
        return 'Answered in the OpenClaw chat prompt.';
      case null:
        return event.score >= THRESHOLDS.block
          ? 'Block tier: blocked outright and never queued.'
          : null;
      default:
        return null;
    }
  })();
  return text ? <p className="muted">{text}</p> : null;
}

/** The full source URL, when it says more than the short label above it. */
export function SourceUrl({ event }: { event: ScanEvent }) {
  if (!event.sourceUrl || event.sourceUrl === event.sourceLabel) return null;
  return <div className="muted break">{event.sourceUrl}</div>;
}

/**
 * Scanned content, score breakdown and facts. `stack` lists them top to bottom (sidebar, queue);
 * `columns` puts the breakdown beside content and facts (wide inline panel). Pass
 * `content={false}` when ReviewDecision already shows the content above the buttons.
 */
export function EventBody({
  event,
  layout,
  content = true,
}: {
  event: ScanEvent;
  layout: 'stack' | 'columns';
  content?: boolean;
}) {
  if (layout === 'columns') {
    return (
      <div className="event-columns">
        <SignalBreakdown event={event} />
        <div className="stack stack--sm">
          {content && <ScannedContent event={event} />}
          <EventFacts event={event} />
        </div>
      </div>
    );
  }
  return (
    <>
      {content && <ScannedContent event={event} />}
      <SignalBreakdown event={event} />
      <EventFacts event={event} />
    </>
  );
}
