import { DecideError, useDecide } from './data/useDecide';
import type { ScanEvent } from './types';
import { Check, X } from '../shared/ui/Icons';

export interface Notice {
  tone: 'ok' | 'warn' | 'error';
  text: string;
}

interface Props {
  event: ScanEvent;
  userId: string | null;
  onNotice: (n: Notice) => void;
}

/** Approve / Deny for a row in queue_state 'pending'. Renders nothing for any other row. */
export function DecisionButtons({ event, userId, onNotice }: Props) {
  const decide = useDecide(userId);
  if (event.queueState !== 'pending') return null;

  const busy = decide.isPending && decide.variables?.id === event.id;

  async function run(approve: boolean) {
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
      <div className="decide__buttons">
        <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => run(true)}>
          <Check /> Approve Once
        </button>
        <button type="button" className="btn btn--danger btn--sm" disabled={busy} onClick={() => run(false)}>
          <X /> Deny
        </button>
      </div>
      <p className="decide__help">
        <strong>Approve</strong> lets the agent repeat this exact call <strong>once</strong>. If the file or page has
        changed since, the plugin scans it again and may queue it again.
      </p>
    </div>
  );
}
