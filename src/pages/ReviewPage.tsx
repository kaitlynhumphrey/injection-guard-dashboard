import { useNavigate, useParams } from 'react-router';
import { useReviewQueue } from '../hooks/useScanEvents';
import { useLayout, useViewer } from '../layout/context';
import { PageHead } from '../components/PageHead';
import { ReviewQueue } from '../components/ReviewQueue';

export function ReviewPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { userId } = useViewer();
  const { onNotice } = useLayout();

  const queueQ = useReviewQueue(true);
  const queue = queueQ.data ?? [];

  // The URL names the open entry. A decided row leaves the queue, so nothing stays open
  // and the next entry doesn't jump open while you're reading.
  const expandedId = queue.some((e) => e.id === eventId) ? eventId! : null;

  const toggle = (id: string) => {
    const pathname = id === expandedId ? '/review' : `/review/${encodeURIComponent(id)}`;
    navigate({ pathname, search: window.location.search }, { replace: true });
  };

  return (
    <>
      <PageHead title="Review queue" subtitle="Approve or deny flagged calls · refreshes every 15 s" />
      <ReviewQueue
        queue={queue}
        loading={queueQ.isLoading}
        error={queueQ.error}
        userId={userId}
        onNotice={onNotice}
        expandedId={expandedId}
        onToggle={toggle}
      />
    </>
  );
}
