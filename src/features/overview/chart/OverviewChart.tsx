import type { EventsResult } from '../../../events/data/useScanEvents';
import { useOverviewChart } from './useOverviewChart';
import { useLayout, useViewer } from '../../../app/context';
import type { TimeRange } from '../../../timeRange/timeRange';
import { ChartEventPanel } from './ChartEventPanel';
import { BucketList } from './BucketList';
import { ChartCard } from './ChartCard';
import { CountsChart } from './CountsChart';
import { DotPlot } from './DotPlot';

interface Props {
  range: TimeRange;
  result: EventsResult | undefined;
  /** When `result` was fetched (ms), which fixes the chart's "now". */
  fetchedAt: number;
  /** Whether the loaded events span several days, for time formatting in the details. */
  multiDay: boolean;
}

/** The Overview chart card: dot plot or stacked counts, with event details or a bucket's events below. */
export function OverviewChart({ range, result, fetchedAt, multiDay }: Props) {
  const c = useOverviewChart(range, result, fetchedAt);
  const { userId } = useViewer();
  const { onNotice } = useLayout();

  const footer =
    c.events.length === 0 ? null : c.selected ? (
      <ChartEventPanel
        event={c.selected}
        multiDay={multiDay}
        userId={userId}
        onNotice={onNotice}
        onClose={c.closeEvent}
        eventsLink={c.eventLink(c.selected.id)}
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
    ) : (
      <p className="muted small chart__hint">
        {c.chartType === 'dots' ? 'Select an event to view details.' : 'Select a column to list its events.'}
      </p>
    );

  return (
    <ChartCard type={c.chartType} onType={c.setChartType} footer={footer}>
      {c.events.length === 0 ? (
        <div className="empty">No events in this range.</div>
      ) : c.chartType === 'dots' ? (
        <DotPlot
          events={c.events}
          from={c.from}
          to={c.to}
          selectedId={c.selected?.id ?? null}
          onSelect={c.toggleEvent}
          loadedFrom={c.loadedFrom}
        />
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
