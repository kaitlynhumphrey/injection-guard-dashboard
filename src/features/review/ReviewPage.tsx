import { useParams } from 'react-router';
import { useNavigateKeepingSearch } from '../../shared/useSearchState';
import { eventPath } from '../../shared/paths';
import { useReviewQueue } from '../../events/data/useScanEvents';
import { useLayout, useViewer } from '../../app/context';
import { PageHead } from '../../shared/ui/PageHead';
import { ReviewQueue } from './ReviewQueue';

export function ReviewPage() {
  const { eventId } = useParams();
  const navigate = useNavigateKeepingSearch();
  const { userId } = useViewer();
  const { onNotice } = useLayout();

  const queueQ = useReviewQueue(true);
  const queue = queueQ.data ?? [];

  // The URL names the open entry. A decided row leaves the queue, so nothing stays open
  // and the next entry doesn't jump open while you're reading.
  const expandedId = queue.some((e) => e.id === eventId) ? eventId! : null;

  const toggle = (id: string) => {
    navigate(eventPath('review', id === expandedId ? null : id));
  };

  return (
    <>
      <PageHead title="Review Queue" subtitle="Approve or deny flagged calls · refreshes every 15 s" />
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
