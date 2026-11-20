import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SCAN_EVENTS, rowToEvent, supabase, type ScanEventRow } from '../lib/supabase';
import { demoDecide, demoEvents } from '../lib/demoData';
import { isLive, rangeQueryKey, windowOf } from '../lib/range';
import type { Range, ScanEvent } from '../lib/types';

/** Realtime is not enabled on scan_events, so poll (DASHBOARD.md §8). */
export const POLL_MS = 15_000;

async function fetchEvents(range: Range): Promise<ScanEvent[]> {
  const { from, toExclusive } = windowOf(range);
  if (!supabase) {
    return demoEvents().filter((e) => e.at >= from && (!toExclusive || e.at < toExclusive));
  }
  let q = supabase.from(SCAN_EVENTS).select('*').gte('event_timestamp', from.toISOString());
  if (toExclusive) q = q.lt('event_timestamp', toExclusive.toISOString());
  const { data, error } = await q.order('event_timestamp', { ascending: true }).limit(2000);
  if (error) throw new Error(error.message);
  return (data as ScanEventRow[]).map(rowToEvent);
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

/** Events in the range, oldest first. A custom window in the past stops polling. */
export function useScanEvents(range: Range, enabled: boolean) {
  return useQuery({
    queryKey: rangeQueryKey(range),
    queryFn: () => fetchEvents(range),
    refetchInterval: () => (isLive(range) ? POLL_MS : false),
    enabled,
  });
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
