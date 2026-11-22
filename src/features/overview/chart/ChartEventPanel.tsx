import { Link } from 'react-router';
import { fmtEventTime } from '../../../events/format';
import type { ScanEvent } from '../../../events/types';
import { EventColumns, EventFacts, ScannedContent, ScoreGauge, SignalBreakdown, SourceUrl, StatusNote } from '../../../events/EventParts';
import { StatusLabel, TierPill } from '../../../events/EventBadges';
import { ArrowRight } from '../../../shared/ui/Icons';

interface Props {
  event: ScanEvent;
  multiDay: boolean;
  onClose: () => void;
  /** Where "View in Events" goes, with the current range kept. */
  eventsLink: { pathname: string; search: string };
  /** This event in the review queue, for rows waiting for a decision. */
  reviewLink: { pathname: string; search: string };
}

/** Details of the event picked on the Overview chart, shown inside the chart card. */
export function ChartEventPanel({ event, multiDay, onClose, eventsLink, reviewLink }: Props) {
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
      {/* Decisions happen in the queue, where the scanned content sits above the buttons. */}
      {event.queueState === 'pending' ? (
        <div className="review-cta">
          <span>Waiting for a reviewer. Read the content and decide in the queue.</span>
          <Link to={reviewLink} className="review-cta__link">
            Review This Event <ArrowRight />
          </Link>
        </div>
      ) : (
        <StatusNote event={event} />
      )}

      <EventColumns>
        <SignalBreakdown event={event} />
        <div className="stack stack--sm">
          <ScannedContent event={event} />
          <EventFacts event={event} />
        </div>
      </EventColumns>
    </section>
  );
}
