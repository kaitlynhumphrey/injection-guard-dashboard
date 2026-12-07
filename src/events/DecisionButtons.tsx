import { useState } from 'react';
import { DecideError, useDecide } from './data/useDecide';
import type { ScanEvent } from './types';
import { THRESHOLDS } from './tiers';
import { Check, X } from '../shared/ui/Icons';
import { useNotice } from '../shared/notice';
import { useViewer } from '../shared/viewer';

/** Approve / Deny for a row in queue_state 'pending'. Renders nothing for any other row. */
export function DecisionButtons({ event }: { event: ScanEvent }) {
  const { userId } = useViewer();
  const onNotice = useNotice();
  const decide = useDecide(userId);
  // Keyed by id so a confirm started on one event never carries over to the next one shown here.
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  if (event.queueState !== 'pending') return null;

  const busy = decide.isPending && decide.variables?.id === event.id;
  // Letting a Critical call run is the riskiest click on the dashboard, so it takes two.
  const needsConfirm = event.score >= THRESHOLDS.critical;
  const confirming = confirmingId === event.id;

  async function run(approve: boolean) {
    setConfirmingId(null);
    try {
      const r = await decide.mutateAsync({ id: event.id, approve });
      onNotice(
        r === 'ok'
          ? {
              tone: 'ok',
              text: approve
                ? `Approved ${event.sourceLabel}. The agent will be told within about 20 seconds and can repeat the call once.`
                : `Denied ${event.sourceLabel}. The agent will be told within about 20 seconds not to retry.`,
            }
          : { tone: 'warn', text: `${event.sourceLabel} was already decided by someone else. Nothing changed.` },
      );
    } catch (e) {
      onNotice({
        tone: 'error',
        text: e instanceof DecideError ? e.message : `Couldn't save the decision: ${(e as Error).message}`,
      });
    }
  }

  return (
    <div className="decide">
      {confirming ? (
        <div className="decide__buttons" role="group" aria-label="Confirm approval">
          <p className="decide__confirm">
            This call scored <strong>{event.score} (Critical)</strong>. Approve it anyway?
          </p>
          <button type="button" className="btn btn--approve" disabled={busy} onClick={() => run(true)} autoFocus>
            <Check /> Yes, approve
          </button>
          <button type="button" className="btn btn--outline" disabled={busy} onClick={() => setConfirmingId(null)}>
            Cancel
          </button>
        </div>
      ) : (
        <div className="decide__buttons">
          <button
            type="button"
            className="btn btn--approve"
            disabled={busy}
            onClick={() => (needsConfirm ? setConfirmingId(event.id) : run(true))}
          >
            <Check /> Approve
          </button>
          <button type="button" className="btn btn--danger" disabled={busy} onClick={() => run(false)}>
            <X /> Deny
          </button>
        </div>
      )}
      <p className="decide__help">
        <strong>Approve</strong> lets the agent repeat this exact call <strong>once</strong>. If the file or page has
        changed since, the plugin scans it again and may queue it again.
      </p>
    </div>
  );
}
