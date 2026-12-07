import type { ReactNode } from 'react';
import type { useWindowEvents } from './data/useScanEvents';
import { Banner } from '../shared/ui/Banner';

type WindowEvents = ReturnType<typeof useWindowEvents>;

interface Props {
  state: Pick<WindowEvents, 'isLoading' | 'isError' | 'error'>;
  children: ReactNode;
}

/**
 * The shared states around a page's window of events: the load error, and a loading card until
 * the first result arrives. Renders `children` once loaded. When the row limit cuts a window, the
 * charts shade the part that didn't load; there is no banner for it.
 */
export function WindowEventsState({ state, children }: Props) {
  const { isLoading, isError, error } = state;
  return (
    <>
      {isError && (
        <Banner tone="error">
          <strong>Couldn't load scan events.</strong> {error?.message}
        </Banner>
      )}
      {isLoading ? <div className="card empty">Loading scan events…</div> : children}
    </>
  );
}
