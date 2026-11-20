import { THRESHOLDS } from '../lib/tiers';
import { fmtEventTime } from '../lib/format';
import type { ScanEvent } from '../lib/types';
import { DecisionButtons, type Notice } from './DecisionButtons';
import { EventFacts, ScannedContent, ScoreGauge, SignalBreakdown } from './EventParts';
import { StatusLabel, TierPill } from './TierPill';

interface Props {
  event: ScanEvent | null;
  multiDay: boolean;
  userId: string | null;
  onNotice: (n: Notice) => void;
}

export function EventDetail({ event, multiDay, userId, onNotice }: Props) {
  if (!event) {
    return (
      <aside aria-label="Event detail" className="card detail">
        <div className="eyebrow">Event detail</div>
        <div className="empty empty--sm">Select an event to see its score breakdown.</div>
      </aside>
    );
  }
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

      <ScoreGauge score={event.score} />

      <div className="stack stack--sm">
        <div className="detail__status">
          <StatusLabel event={event} />
        </div>
        <StatusNote event={event} />
        <DecisionButtons event={event} userId={userId} onNotice={onNotice} />
      </div>

      <ScannedContent payload={event.payload} />
      <SignalBreakdown event={event} />
      <EventFacts event={event} />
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
