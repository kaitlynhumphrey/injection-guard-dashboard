import type { ScanEvent } from './types';
import { DecisionButtons } from './DecisionButtons';
import { ScannedContent } from './EventParts';

/**
 * The scanned content directly above Approve / Deny, as one unit, so a reviewer always sees what
 * they are deciding on. Use this instead of DecisionButtons on its own. Renders nothing unless
 * the row is waiting for review (queue_state 'pending').
 */
export function ReviewDecision({ event }: { event: ScanEvent }) {
  if (event.queueState !== 'pending') return null;
  return (
    <div className="review-decision">
      <ScannedContent event={event} tall />
      <DecisionButtons event={event} />
    </div>
  );
}
