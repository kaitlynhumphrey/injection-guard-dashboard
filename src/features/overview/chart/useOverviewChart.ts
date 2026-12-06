import { useMemo, useState } from 'react';
import { eventPath } from '../../../shared/paths';
import { toUtcParam, windowOf } from '../../../timeRange/timeRange';
import { revealElement } from '../../../shared/scroll';
import { bucketize, chooseStep, type Bucket } from './timeScale';
import type { TimeRange } from '../../../timeRange/timeRange';
import type { EventsResult } from '../../../events/data/useScanEvents';
import { useTimeRangeSearch, useSearchParam } from '../../../shared/useSearchState';

const MAX_BUCKETS = 48;

/**
 * State for the Overview activity card: the time window as of the last fetch, the flagged calls
 * bucketed over it, the picked bucket, the picked event (?event=), and links to other tabs.
 */
export function useOverviewChart(range: TimeRange, result: EventsResult | undefined, fetchedAt: number) {
  const events = useMemo(() => result?.events ?? [], [result]);
  const flagged = useMemo(() => events.filter((e) => e.score > 0), [events]);

  // Rounded up to the minute so the x axis stays steady between polls.
  const now = new Date(Math.ceil(fetchedAt / 60_000) * 60_000);
  const win = windowOf(range, now);
  const fromMs = win.from.getTime();
  const toMs = (win.toExclusive ?? now).getTime();
  const from = useMemo(() => new Date(fromMs), [fromMs]);
  const to = useMemo(() => new Date(toMs), [toMs]);

  // When the row limit cut the window, the chart shades everything before the oldest loaded event.
  const loadedFrom = result && result.events.length < result.total ? (events[0]?.at ?? null) : null;

  const stepMin = chooseStep(from, to, MAX_BUCKETS);
  const buckets = useMemo(() => bucketize(flagged, from, to, stepMin), [flagged, from, to, stepMin]);
  const [bucketStart, setBucketStart] = useState<number | null>(null);
  const bucket = buckets.find((b) => b.start.getTime() === bucketStart) ?? null;

  // The picked event closes by itself if it leaves the range.
  const [eventParam, setEventParam] = useSearchParam('event');
  const selected = events.find((e) => e.id === eventParam) ?? null;

  const rangeSearch = useTimeRangeSearch();

  return {
    flagged,
    from,
    to,
    loadedFrom,
    stepMin,
    buckets,
    bucket,
    selected,
    /** Pick from the bucket list. */
    openEvent: (id: string) => {
      setEventParam(id);
      revealElement('chart-detail');
    },
    closeEvent: () => setEventParam(null),
    toggleBucket: (b: Bucket) => {
      const opening = b.start.getTime() !== bucketStart;
      setBucketStart(opening ? b.start.getTime() : null);
      setEventParam(null);
      if (opening) revealElement('bucket-list');
    },
    closeBucket: () => setBucketStart(null),
    /** The event on the Events tab, keeping the range. */
    eventLink: (id: string) => ({ pathname: eventPath('events', id), search: rangeSearch }),
    reviewLink: (id: string) => ({ pathname: eventPath('review', id), search: rangeSearch }),
    /** The Events tab narrowed to exactly one bucket. A To with seconds is inclusive of that second, so end − 1 s. */
    bucketLink: (b: Bucket) => ({
      pathname: eventPath('events'),
      search: `?${new URLSearchParams({ range: 'custom', from: toUtcParam(b.start), to: toUtcParam(new Date(b.end.getTime() - 1000)), flagged: '1' })}`,
    }),
  };
}
