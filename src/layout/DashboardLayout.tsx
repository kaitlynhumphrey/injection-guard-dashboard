import { useState } from 'react';
import { Outlet } from 'react-router';
import { useReviewQueue, useWindowEvents } from '../hooks/useScanEvents';
import { useRange } from '../hooks/useRange';
import { supabase } from '../lib/supabase';
import { latestAgent } from '../lib/summary';
import { Header } from '../components/Header';
import { NoticeBar } from '../components/NoticeBar';
import type { Notice } from '../components/DecisionButtons';
import { useViewer, type LayoutContext } from './context';

export function DashboardLayout() {
  const { email } = useViewer();
  const [range] = useRange();
  const [notice, setNotice] = useState<Notice | null>(null);

  // Same query keys as the pages, so React Query shares the requests.
  const eventsQ = useWindowEvents(range);
  const queueQ = useReviewQueue(true);
  const agent = latestAgent(eventsQ.events);

  const ctx: LayoutContext = { onNotice: setNotice };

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
        <Outlet context={ctx} />
      </main>
    </div>
  );
}
