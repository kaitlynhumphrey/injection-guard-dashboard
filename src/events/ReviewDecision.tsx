import type { ScanEvent } from './types';
import { DecisionButtons, type Notice } from './DecisionButtons';
import { ScannedContent } from './EventParts';

interface Props {
  event: ScanEvent;
  userId: string | null;
  onNotice: (n: Notice) => void;
}

/**
 * The scanned content directly above Approve / Deny, as one unit, so a reviewer always sees what
 * they are deciding on. Use this instead of DecisionButtons on its own. Renders nothing unless
 * the row is waiting for review (queue_state 'pending').
 */
export function ReviewDecision({ event, userId, onNotice }: Props) {
  if (event.queueState !== 'pending') return null;
  return (
    <div className="review-decision">
      <ScannedContent event={event} tall />
      <DecisionButtons event={event} userId={userId} onNotice={onNotice} />
    </div>
  );
}
