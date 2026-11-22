import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { source } from './source';
import { isLive, timeRangeQueryKey, windowOf } from '../../timeRange/timeRange';
import type { TimeRange } from '../../timeRange/timeRange';
import type { ScanEvent } from '../types';

/** Realtime is not enabled on scan_events, so poll (DASHBOARD.md §8). */
const POLL_MS = 15_000;

/** Most rows loaded for on-screen views. Supabase can cap one request lower (max_rows); `total` tells us either way. */
const VIEW_LIMIT = 2000;

export interface EventsResult {
  /** The latest rows in the window, oldest first. Fewer than `total` when the window is too big to load. */
  events: ScanEvent[];
  /** Every row in the window, loaded or not. */
  total: number;
}

async function fetchEvents(range: TimeRange): Promise<EventsResult> {
  const { from, toExclusive } = windowOf(range);
  return source.window(from, toExclusive, VIEW_LIMIT);
}

/** The latest events in the range (see EventsResult). A custom window in the past stops polling. */
function useScanEvents(range: TimeRange) {
  return useQuery({
    queryKey: timeRangeQueryKey(range),
    queryFn: () => fetchEvents(range),
    refetchInterval: () => (isLive(range) ? POLL_MS : false),
  });
}

const NO_EVENTS: ScanEvent[] = [];

/**
 * The window's events for pages: the loaded events (a stable empty list while loading), the
 * window's total row count, and the query state. Fields are picked explicitly rather than spread,
 * so React Query only re-renders for the ones read.
 */
export function useWindowEvents(range: TimeRange) {
  const { data, dataUpdatedAt, isLoading, isError, error } = useScanEvents(range);
  const events = useMemo(() => data?.events ?? NO_EVENTS, [data]);
  return { data, events, total: data?.total ?? 0, dataUpdatedAt, isLoading, isError, error };
}

/** Every row waiting for review, oldest first, whatever the time range. */
export function useReviewQueue() {
  return useQuery({
    queryKey: ['scan_events', 'queue'],
    queryFn: () => source.queue(),
    refetchInterval: POLL_MS,
  });
}
