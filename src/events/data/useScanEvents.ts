import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { demoEvents } from './demoData';
import { demoInWindow, windowQuery } from './eventWindow';
import { SCAN_EVENTS, rowToEvent, supabase, throwIfError, type ScanEventRow } from './supabase';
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
  if (!supabase) {
    const all = demoInWindow(from, toExclusive);
    return { events: all.slice(-VIEW_LIMIT), total: all.length };
  }
  // Newest first, so a window that's too big drops its oldest rows, not the latest ones.
  const { data, error, count } = await windowQuery(from, toExclusive, 'exact')
    .order('event_timestamp', { ascending: false })
    .limit(VIEW_LIMIT);
  throwIfError(error);
  const events = (data as ScanEventRow[]).map(rowToEvent).reverse();
  return { events, total: count ?? events.length };
}

/** Pending rows wait with no time limit, so the queue ignores the date range. Oldest first. */
async function fetchQueue(): Promise<ScanEvent[]> {
  if (!supabase) return demoEvents().filter((e) => e.queueState === 'pending');
  const { data, error } = await supabase
    .from(SCAN_EVENTS)
    .select('*')
    .eq('queue_state', 'pending')
    .order('event_timestamp', { ascending: true });
  throwIfError(error);
  return (data as ScanEventRow[]).map(rowToEvent);
}

/** The latest events in the range (see EventsResult). A custom window in the past stops polling. */
export function useScanEvents(range: TimeRange, enabled: boolean) {
  return useQuery({
    queryKey: timeRangeQueryKey(range),
    queryFn: () => fetchEvents(range),
    refetchInterval: () => (isLive(range) ? POLL_MS : false),
    enabled,
  });
}

const NO_EVENTS: ScanEvent[] = [];

/**
 * The window's events for pages: the loaded events (a stable empty list while loading), the
 * window's total row count, and the query state. Fields are picked explicitly rather than spread,
 * so React Query only re-renders for the ones read.
 */
export function useWindowEvents(range: TimeRange) {
  const { data, dataUpdatedAt, isLoading, isError, error } = useScanEvents(range, true);
  const events = useMemo(() => data?.events ?? NO_EVENTS, [data]);
  return { data, events, total: data?.total ?? 0, dataUpdatedAt, isLoading, isError, error };
}

export function useReviewQueue(enabled: boolean) {
  return useQuery({
    queryKey: ['scan_events', 'queue'],
    queryFn: fetchQueue,
    refetchInterval: POLL_MS,
    enabled,
  });
}
