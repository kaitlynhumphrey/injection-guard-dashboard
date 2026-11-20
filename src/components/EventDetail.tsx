import { fmtEventTime } from '../lib/format';
import type { ScanEvent } from '../lib/types';
import { DecisionButtons, type Notice } from './DecisionButtons';
import { EventBody, ScoreGauge, SourceUrl, StatusNote } from './EventParts';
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
        <DecisionButtons event={event} userId={userId} onNotice={onNotice} />
      </div>

      <EventBody event={event} layout="stack" />
    </aside>
  );
}
