import { THRESHOLDS, TIERS, tierOf } from '../lib/tiers';
import { fmtDateTime, fmtEventTime } from '../lib/format';
import type { ScanEvent } from '../lib/types';
import { DecisionButtons, type Notice } from './DecisionButtons';
import { StatusLabel, TierPill } from './TierPill';

interface Props {
  event: ScanEvent | null;
  multiDay: boolean;
  userId: string | null;
  onNotice: (n: Notice) => void;
}

const RESOLUTION_LABEL: Record<string, string> = {
  'allow-once': 'allow once',
  'allow-always': 'allow always',
  deny: 'deny',
  timeout: 'prompt expired',
  cancelled: 'cancelled (agent run stopped)',
};

export function EventDetail({ event, multiDay, userId, onNotice }: Props) {
  if (!event) {
    return (
      <aside aria-label="Event detail" className="card detail">
        <div className="eyebrow">Event detail</div>
        <div className="empty empty--sm">Select an event to see its score breakdown.</div>
      </aside>
    );
  }
  const t = tierOf(event.score);
  return (
    <aside aria-label="Event detail" className="card detail">
      <div className="stack stack--tight">
        <div className="eyebrow">Event detail</div>
        <div className="mono detail__file">{event.sourceLabel}</div>
        {event.sourceUrl && event.sourceUrl !== event.sourceLabel && <div className="muted break">{event.sourceUrl}</div>}
      </div>

      <div className="detail__score">
        <div className="detail__big">{event.score}</div>
        <div className="stack stack--tight" style={{ alignItems: 'flex-start' }}>
          <TierPill score={event.score} />
          <span className="muted">{fmtEventTime(event.at, multiDay)}</span>
        </div>
      </div>

      <div className="gauge" role="img" aria-label={`Score ${event.score} of 100`}>
        <div className="gauge__fill" style={{ width: `${event.score}%`, background: t.bar }} />
        <div className="gauge__tick" style={{ left: `${THRESHOLDS.ask}%`, background: TIERS.ask.bar }} />
        <div className="gauge__tick" style={{ left: `${THRESHOLDS.critical}%`, background: TIERS.critical.bar }} />
        <div className="gauge__tick" style={{ left: `${THRESHOLDS.block}%`, background: TIERS.blocked.bar }} />
      </div>

      <div className="stack stack--sm">
        <div className="detail__status">
          <StatusLabel event={event} />
        </div>
        <StatusNote event={event} />
        <DecisionButtons event={event} userId={userId} onNotice={onNotice} />
      </div>

      {event.payload && (
        <div className="stack stack--tight">
          <div className="strong small">Scanned content <span className="muted xsmall">(untrusted, first 500 chars)</span></div>
          <pre className="payload">{event.payload}</pre>
        </div>
      )}

      <div className="stack stack--sm">
        <div className="strong small">Score breakdown</div>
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

      <div className="facts">
        <div><span className="muted">Tool</span><span className="mono">{event.tool}</span></div>
        <div><span className="muted">Agent</span><span className="mono">{event.agent ?? '—'}</span></div>
        <div><span className="muted">Hook</span><span className="mono">{event.hook}</span></div>
        <div><span className="muted">Outcome</span><span className="mono">{event.outcome}</span></div>
        {event.resolution && (
          <div><span className="muted">Resolution</span><span>{RESOLUTION_LABEL[event.resolution] ?? event.resolution}</span></div>
        )}
        {event.resolvedAt && <div><span className="muted">Decided</span><span>{fmtDateTime(event.resolvedAt)}</span></div>}
        {event.reviewedAt && <div><span className="muted">Reviewed</span><span>{fmtDateTime(event.reviewedAt)}</span></div>}
        {event.wokenAt && <div><span className="muted">Agent told</span><span>{fmtDateTime(event.wokenAt)}</span></div>}
        {event.consumedAt && <div><span className="muted">Approval used</span><span>{fmtDateTime(event.consumedAt)}</span></div>}
        {event.toolCallId && <div><span className="muted">Tool call id</span><span className="mono break">{event.toolCallId}</span></div>}
      </div>
    </aside>
  );
}

function StatusNote({ event }: { event: ScanEvent }) {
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
