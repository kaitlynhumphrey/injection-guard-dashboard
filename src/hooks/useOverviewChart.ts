import { useMemo, useState } from 'react';
import type { ChartType } from '../components/charts/chartTheme';
import { eventPath } from '../lib/paths';
import { toUtcParam, windowOf } from '../lib/range';
import { bucketize, chooseStep, type Bucket } from '../lib/timeScale';
import type { Range } from '../lib/types';
import type { EventsResult } from './useScanEvents';
import { useRangeSearch, useSearchParam } from './useSearchState';

const MAX_BUCKETS = 48;

/** After the next paint, scroll an element into view only as far as needed (it can land below the fold). */
const reveal = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));

/**
 * State for the Overview chart card: the time window as of the last fetch, the chart type (?chart=),
 * the picked event (?event=), the picked bucket, and links to the Events tab.
 */
export function useOverviewChart(range: Range, result: EventsResult | undefined, fetchedAt: number) {
  const events = useMemo(() => result?.events ?? [], [result]);

  // Rounded up to the minute so the x axis stays steady between polls.
  const now = new Date(Math.ceil(fetchedAt / 60_000) * 60_000);
  const win = windowOf(range, now);
  const fromMs = win.from.getTime();
  const toMs = (win.toExclusive ?? now).getTime();
  const from = useMemo(() => new Date(fromMs), [fromMs]);
  const to = useMemo(() => new Date(toMs), [toMs]);

  // When the row limit cut the window, the charts shade everything before the oldest loaded event.
  const loadedFrom = result && result.events.length < result.total ? (events[0]?.at ?? null) : null;

  const [chartParam, setChartParam] = useSearchParam('chart');
  const chartType: ChartType = chartParam === 'counts' ? 'counts' : 'dots';

  const stepMin = chooseStep(from, to, MAX_BUCKETS);
  const buckets = useMemo(() => bucketize(events, from, to, stepMin), [events, from, to, stepMin]);
  const [bucketStart, setBucketStart] = useState<number | null>(null);
  const bucket = chartType === 'counts' ? (buckets.find((b) => b.start.getTime() === bucketStart) ?? null) : null;

  // The picked event closes by itself if it leaves the range.
  const [eventParam, setEventParam] = useSearchParam('event');
  const selected = events.find((e) => e.id === eventParam) ?? null;

  const rangeSearch = useRangeSearch();

  return {
    events,
    from,
    to,
    loadedFrom,
    chartType,
    setChartType: (t: ChartType) => {
      setBucketStart(null);
      setChartParam(t === 'counts' ? 'counts' : null);
    },
    stepMin,
    buckets,
    bucket,
    selected,
    /** Click on a dot: open it, or close it if it's already open. */
    toggleEvent: (id: string) => {
      const opening = id !== selected?.id;
      setEventParam(opening ? id : null);
      if (opening) reveal('chart-detail');
    },
    /** Pick from the bucket list: always open. */
    openEvent: (id: string) => {
      setEventParam(id);
      reveal('chart-detail');
    },
    closeEvent: () => setEventParam(null),
    toggleBucket: (b: Bucket) => {
      const opening = b.start.getTime() !== bucketStart;
      setBucketStart(opening ? b.start.getTime() : null);
      setEventParam(null);
      if (opening) reveal('bucket-list');
    },
    closeBucket: () => setBucketStart(null),
    /** The event on the Events tab, keeping the range. */
    eventLink: (id: string) => ({ pathname: eventPath('events', id), search: rangeSearch }),
    /** The Events tab narrowed to exactly one bucket. A To with seconds is inclusive of that second, so end − 1 s. */
    bucketLink: (b: Bucket) => ({
      pathname: eventPath('events'),
      search: `?${new URLSearchParams({ range: 'custom', from: toUtcParam(b.start), to: toUtcParam(new Date(b.end.getTime() - 1000)) })}`,
    }),
  };
}
