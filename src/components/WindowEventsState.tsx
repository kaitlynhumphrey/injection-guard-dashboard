import type { ReactNode } from 'react';
import type { useWindowEvents } from '../hooks/useScanEvents';
import { RowLimitNotice } from './RowLimitNotice';

type WindowEvents = ReturnType<typeof useWindowEvents>;

interface Props {
  state: Pick<WindowEvents, 'data' | 'events' | 'total' | 'isLoading' | 'isError' | 'error'>;
  /** Mention in the row-limit warning that Export CSV includes every event (Events tab). */
  exportHint?: boolean;
  children: ReactNode;
}

/**
 * The shared states around a page's window of events: the load error, the row-limit warning,
 * and a loading card until the first result arrives. Renders `children` once loaded.
 */
export function WindowEventsState({ state, exportHint, children }: Props) {
  const { data, events, total, isLoading, isError, error } = state;
  return (
    <>
      {isError && (
        <div role="alert" className="banner banner--error">
          <div className="banner__text">
            <strong>Couldn't load scan events.</strong> {error?.message}
          </div>
        </div>
      )}
      {data && <RowLimitNotice shown={events.length} total={total} exportHint={exportHint} />}
      {isLoading ? <div className="card empty">Loading scan events…</div> : children}
    </>
  );
}
