import { Link } from 'react-router';
import { fmtEventTime } from '../lib/format';
import type { ScanEvent } from '../lib/types';
import { DecisionButtons, type Notice } from './DecisionButtons';
import { EventFacts, ScannedContent, ScoreGauge, SignalBreakdown, StatusNote } from './EventParts';
import { StatusLabel, TierPill } from './TierPill';

interface Props {
  event: ScanEvent;
  multiDay: boolean;
  userId: string | null;
  onNotice: (n: Notice) => void;
  onClose: () => void;
  /** Where "View in Events" goes, with the current range kept. */
  eventsLink: { pathname: string; search: string };
}

/** Details of the event picked on the Overview chart, shown inside the chart card. */
export function ChartEventPanel({ event, multiDay, userId, onNotice, onClose, eventsLink }: Props) {
  return (
    <section id="chart-detail" aria-label="Selected event" className="chart-detail">
      <div className="chart-detail__head">
        <div className="stack stack--tight chart-detail__title">
          <div className="mono medium break">{event.sourceLabel}</div>
          {event.sourceUrl && event.sourceUrl !== event.sourceLabel && <div className="muted break">{event.sourceUrl}</div>}
          <div className="chart-detail__meta">
            <span className="muted">{fmtEventTime(event.at, multiDay)}</span>
            <TierPill score={event.score} />
            <StatusLabel event={event} />
          </div>
        </div>
        <div className="chart-detail__actions">
          <Link to={eventsLink} className="small">View in Events</Link>
          <button type="button" className="notice__close" aria-label="Close event details" onClick={onClose}>×</button>
        </div>
      </div>

      <ScoreGauge score={event.score} />
      <StatusNote event={event} />
      <DecisionButtons event={event} userId={userId} onNotice={onNotice} />

      <div className="chart-detail__grid">
        <SignalBreakdown event={event} />
        <div className="stack stack--sm">
          <ScannedContent payload={event.payload} />
          <EventFacts event={event} />
        </div>
      </div>
    </section>
  );
}
