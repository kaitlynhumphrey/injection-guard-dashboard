import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SCAN_EVENTS, rowToEvent, supabase, type ScanEventRow } from '../lib/supabase';
import { demoDecide, demoEvents } from '../lib/demoData';
import { isLive, rangeQueryKey, windowOf } from '../lib/range';
import type { Range, ScanEvent } from '../lib/types';

/** Realtime is not enabled on scan_events, so poll (DASHBOARD.md §8). */
export const POLL_MS = 15_000;

/** Most rows loaded for on-screen views. Supabase can cap one request lower (max_rows); `total` tells us either way. */
export const VIEW_LIMIT = 2000;
/** Page size for complete exports. */
const EXPORT_PAGE = 1000;

export interface EventsResult {
  /** The latest rows in the window, oldest first. Fewer than `total` when the window is too big to load. */
  events: ScanEvent[];
  /** Every row in the window, loaded or not. */
  total: number;
}

function demoInWindow(from: Date, toExclusive: Date | null): ScanEvent[] {
  return demoEvents().filter((e) => e.at >= from && (!toExclusive || e.at < toExclusive));
}

/**
 * The one definition of "rows in this window" (from inclusive, toExclusive exclusive), shared by
 * the on-screen view and the CSV export so the two can never disagree. Requires `supabase`.
 */
function windowQuery(from: Date, toExclusive: Date | null, count?: 'exact') {
  let q = supabase!.from(SCAN_EVENTS).select('*', count ? { count } : undefined).gte('event_timestamp', from.toISOString());
  if (toExclusive) q = q.lt('event_timestamp', toExclusive.toISOString());
  return q;
}

async function fetchEvents(range: Range): Promise<EventsResult> {
  const { from, toExclusive } = windowOf(range);
  if (!supabase) {
    const all = demoInWindow(from, toExclusive);
    return { events: all.slice(-VIEW_LIMIT), total: all.length };
  }
  // Newest first, so a window that's too big drops its oldest rows, not the latest ones.
  const { data, error, count } = await windowQuery(from, toExclusive, 'exact')
    .order('event_timestamp', { ascending: false })
    .limit(VIEW_LIMIT);
  if (error) throw new Error(error.message);
  const events = (data as ScanEventRow[]).map(rowToEvent).reverse();
  return { events, total: count ?? events.length };
}

export interface ExportResult {
  /** Every row in the window, oldest first. */
  events: ScanEvent[];
  /** Row count Supabase reported up front, to check the export is complete. */
  expected: number;
}

/**
 * Every row in the window, fetched page by page, for complete CSV exports.
 * Open-ended presets are frozen at "now" so all pages see the same window.
 */
export async function fetchAllEvents(range: Range): Promise<ExportResult> {
  const now = new Date();
  const { from, toExclusive } = windowOf(range, now);
  const end = toExclusive ?? now;
  if (!supabase) {
    const all = demoInWindow(from, end);
    return { events: all, expected: all.length };
  }
  const events: ScanEvent[] = [];
  let expected: number | null = null;
  // Stop on an empty page rather than a short one: Supabase may cap pages below EXPORT_PAGE.
  for (;;) {
    const { data, error, count } = await windowQuery(from, end, expected === null ? 'exact' : undefined)
      .order('event_timestamp', { ascending: true })
      .order('id', { ascending: true }) // stable order across pages for equal timestamps
      .range(events.length, events.length + EXPORT_PAGE - 1);
    if (error) throw new Error(error.message);
    if (expected === null) expected = count ?? 0;
    if (data.length === 0) break;
    events.push(...(data as ScanEventRow[]).map(rowToEvent));
    if (events.length >= expected) break;
  }
  return { events, expected: expected ?? events.length };
}

/** Pending rows wait with no time limit, so the queue ignores the date range. Oldest first. */
async function fetchQueue(): Promise<ScanEvent[]> {
  if (!supabase) return demoEvents().filter((e) => e.queueState === 'pending');
  const { data, error } = await supabase
    .from(SCAN_EVENTS)
    .select('*')
    .eq('queue_state', 'pending')
    .order('event_timestamp', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as ScanEventRow[]).map(rowToEvent);
}

/** The latest events in the range (see EventsResult). A custom window in the past stops polling. */
export function useScanEvents(range: Range, enabled: boolean) {
  return useQuery({
    queryKey: rangeQueryKey(range),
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
export function useWindowEvents(range: Range) {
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

export type DecideResult = 'ok' | 'already-decided';

export class DecideError extends Error {}

/**
 * The only write the dashboard makes (DASHBOARD.md §9). Guarded by queue_state = 'pending'
 * so two reviewers can't both decide the same row.
 */
export function useDecide(userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }): Promise<DecideResult> => {
      if (!supabase) return demoDecide(id, approve) ? 'ok' : 'already-decided';
      if (!userId) throw new DecideError('You are signed out. Sign in again.');
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from(SCAN_EVENTS)
        .update({
          queue_state: approve ? 'approved' : 'denied',
          resolution: approve ? 'allow-once' : 'deny',
          resolved_at: now,
          reviewed_by: userId,
          reviewed_at: now,
        })
        .eq('id', id)
        .eq('queue_state', 'pending')
        .select('id');
      if (error) {
        throw new DecideError(
          /row-level security|permission/i.test(error.message)
            ? 'Supabase refused the change. Check that your account is still a reviewer.'
            : error.message,
        );
      }
      return data.length === 0 ? 'already-decided' : 'ok';
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['scan_events'] }),
  });
}
