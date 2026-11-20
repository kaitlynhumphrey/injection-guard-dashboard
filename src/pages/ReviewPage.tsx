import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useReviewQueue } from '../hooks/useScanEvents';
import { isMultiDay } from '../lib/summary';
import { scrollToDetailOnMobile } from '../lib/scroll';
import { useLayout, useViewer } from '../layout/context';
import { PageHead } from '../components/PageHead';
import { ReviewQueue } from '../components/ReviewQueue';
import { EventDetail } from '../components/EventDetail';

export function ReviewPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { userId } = useViewer();
  const { onNotice } = useLayout();

  const queueQ = useReviewQueue(true);
  const queue = useMemo(() => queueQ.data ?? [], [queueQ.data]);
  const multiDay = useMemo(() => isMultiDay(queue), [queue]);

  // Once a decided row drops out of the queue, fall back to the oldest pending one.
  const selected = queue.find((e) => e.id === eventId) ?? queue[0] ?? null;

  const select = (id: string) => {
    navigate({ pathname: `/review/${encodeURIComponent(id)}`, search: window.location.search }, { replace: true });
    scrollToDetailOnMobile();
  };

  return (
    <>
      <PageHead title="Review queue" subtitle="Approve or deny flagged calls · refreshes every 15 s" />
      <section className="row row--top">
        <div className="row__main">
          <ReviewQueue
            queue={queue}
            loading={queueQ.isLoading}
            error={queueQ.error}
            userId={userId}
            onNotice={onNotice}
            selectedId={selected?.id ?? null}
            onSelect={select}
          />
        </div>
        <div className="row__side row__side--wide" id="detail">
          <EventDetail event={selected} multiDay={multiDay} userId={userId} onNotice={onNotice} />
        </div>
      </section>
    </>
  );
}
