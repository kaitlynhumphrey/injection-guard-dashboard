import { useState } from 'react';
import { Outlet } from 'react-router';
import { useReviewQueue, useWindowEvents } from '../events/data/useScanEvents';
import { useTimeRange } from '../timeRange/useTimeRange';
import { supabase } from '../events/data/supabase';
import { latestAgent } from '../events/summary';
import { Header } from './Header';
import { NoticeBar } from './NoticeBar';
import { NoticeContext, type Notice } from '../shared/notice';
import { useViewer } from '../shared/viewer';

export function DashboardLayout() {
  const { email } = useViewer();
  const [range] = useTimeRange();
  const [notice, setNotice] = useState<Notice | null>(null);

  // Same query keys as the pages, so React Query shares the requests.
  const eventsQ = useWindowEvents(range);
  const queueQ = useReviewQueue();
  const agent = latestAgent(eventsQ.events);

  return (
    <div className="app">
      <Header
        live={!!supabase}
        error={eventsQ.isError || queueQ.isError}
        agent={agent}
        email={email}
        pending={queueQ.data?.length ?? 0}
      />
      <main className="main">
        <NoticeBar notice={notice} onDismiss={() => setNotice(null)} />
        <NoticeContext.Provider value={setNotice}>
          <Outlet />
        </NoticeContext.Provider>
      </main>
    </div>
  );
}
