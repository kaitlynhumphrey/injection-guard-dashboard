import type { EventsResult } from '../../../events/data/useScanEvents';
import { useOverviewChart } from './useOverviewChart';
import type { TimeRange } from '../../../timeRange/timeRange';
import { ChartEventPanel } from './ChartEventPanel';
import { BucketList } from './BucketList';
import { ChartCard } from './ChartCard';
import { CountsChart } from './CountsChart';

interface Props {
  range: TimeRange;
  result: EventsResult | undefined;
  /** When `result` was fetched (ms), which fixes the chart's "now". */
  fetchedAt: number;
  /** Whether the loaded events span several days, for time formatting in the details. */
  multiDay: boolean;
}

/** The Overview activity card: flagged calls per bucket, with a column's events or one event's details below. */
export function OverviewChart({ range, result, fetchedAt, multiDay }: Props) {
  const c = useOverviewChart(range, result, fetchedAt);

  const footer = c.selected ? (
    <ChartEventPanel
      event={c.selected}
      multiDay={multiDay}
      onClose={c.closeEvent}
      eventsLink={c.eventLink(c.selected.id)}
      reviewLink={c.reviewLink(c.selected.id)}
    />
  ) : c.bucket ? (
    <div id="bucket-list">
      <BucketList
        bucket={c.bucket}
        multiDay={multiDay}
        onSelectEvent={c.openEvent}
        onClose={c.closeBucket}
        eventsLink={c.bucketLink(c.bucket)}
      />
    </div>
  ) : null;

  return (
    <ChartCard footer={footer}>
      {c.flagged.length === 0 ? (
        <div className="empty empty--sm">No flagged calls in this range.</div>
      ) : (
        <CountsChart
          buckets={c.buckets}
          stepMin={c.stepMin}
          from={c.from}
          to={c.to}
          selectedStart={c.bucket?.start.getTime() ?? null}
          onSelect={c.toggleBucket}
          loadedFrom={c.loadedFrom}
        />
      )}
    </ChartCard>
  );
}
