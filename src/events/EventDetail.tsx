import { fmtEventTime } from './format';
import type { ScanEvent } from './types';
import { ReviewDecision } from './ReviewDecision';
import { EventFacts, ScannedContent, ScoreGauge, SignalBreakdown, SourceUrl, StatusNote } from './EventParts';
import { StatusLabel, TierPill } from './EventBadges';

interface Props {
  event: ScanEvent | null;
  multiDay: boolean;
}

export function EventDetail({ event, multiDay }: Props) {
  if (!event) {
    return (
      <aside aria-label="Event detail" className="card detail">
        <div className="eyebrow">Event Detail</div>
        <div className="empty empty--sm">Select an event to see its score breakdown.</div>
      </aside>
    );
  }
  return (
    <aside aria-label="Event detail" className="card detail">
      <div className="stack stack--tight">
        <div className="eyebrow">Event Detail</div>
        <div className="mono detail__file">{event.sourceLabel}</div>
        <SourceUrl event={event} />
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
        <ReviewDecision event={event} />
      </div>

      {/* Pending rows already show the content above the decision. */}
      {event.queueState !== 'pending' && <ScannedContent event={event} />}
      <SignalBreakdown event={event} />
      <EventFacts event={event} />
    </aside>
  );
}
