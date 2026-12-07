import { useCallback, useState } from 'react';
import { Outlet } from 'react-router';
import { useReviewQueue } from '../events/data/useScanEvents';
import { Header } from './Header';
import { NoticeBar } from './NoticeBar';
import { NoticeContext, type Notice } from '../shared/notice';
import { useViewer } from '../shared/viewer';

export function DashboardLayout() {
  const { email } = useViewer();
  const [notice, setNotice] = useState<Notice | null>(null);
  // Stable, so the 15 s polling re-renders don't restart NoticeBar's auto-dismiss timer.
  const dismissNotice = useCallback(() => setNotice(null), []);

  // Same query key as the Review Queue page, so React Query shares the request.
  const queueQ = useReviewQueue();

  return (
    <div className="app">
      <Header email={email} pending={queueQ.data?.length ?? 0} />
      <main className="main">
        <NoticeBar notice={notice} onDismiss={dismissNotice} />
        <NoticeContext.Provider value={setNotice}>
          <Outlet />
        </NoticeContext.Provider>
      </main>
    </div>
  );
}
