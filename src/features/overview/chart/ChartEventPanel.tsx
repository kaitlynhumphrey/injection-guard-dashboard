import { Link } from 'react-router';
import { fmtEventTime } from '../../../events/format';
import type { ScanEvent } from '../../../events/types';
import { DecisionButtons, type Notice } from '../../../events/DecisionButtons';
import { EventBody, ScoreGauge, SourceUrl, StatusNote } from '../../../events/EventParts';
import { StatusLabel, TierPill } from '../../../events/TierPill';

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
      <div className="panel-head">
        <div className="stack stack--tight chart-detail__title">
          <div className="mono medium break">{event.sourceLabel}</div>
          <SourceUrl event={event} />
          <div className="chart-detail__meta">
            <span className="muted">{fmtEventTime(event.at, multiDay)}</span>
            <TierPill score={event.score} />
            <StatusLabel event={event} />
          </div>
        </div>
        <div className="panel-head__actions">
          <Link to={eventsLink} className="small">View in Events</Link>
          <button type="button" className="icon-btn" aria-label="Close event details" onClick={onClose}>×</button>
        </div>
      </div>

      <ScoreGauge score={event.score} />
      <StatusNote event={event} />
      <DecisionButtons event={event} userId={userId} onNotice={onNotice} />

      <EventBody event={event} layout="columns" />
    </section>
  );
}
