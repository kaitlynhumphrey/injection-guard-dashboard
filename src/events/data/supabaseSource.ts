import type { SupabaseClient } from '@supabase/supabase-js';
import { DecideError, type DataSource } from './dataSource';
import { REVIEWERS, SCAN_EVENTS, rowToEvent, throwIfError, type ScanEventRow } from './supabase';

/** Reads and the one write against public.scan_events and public.reviewers (DASHBOARD.md §8–9). */
export function supabaseSource(db: SupabaseClient): DataSource {
  /** The one definition of "rows in this window", shared by `window` and `page`. */
  const inWindow = (from: Date, toExclusive: Date | null, withTotal: boolean) => {
    let q = db
      .from(SCAN_EVENTS)
      .select('*', withTotal ? { count: 'exact' } : undefined)
      .gte('event_timestamp', from.toISOString());
    if (toExclusive) q = q.lt('event_timestamp', toExclusive.toISOString());
    return q;
  };

  return {
    async window(from, toExclusive, limit) {
      // Newest first, so a window that's too big drops its oldest rows, not the latest ones.
      const { data, error, count } = await inWindow(from, toExclusive, true)
        .order('event_timestamp', { ascending: false })
        .limit(limit);
      throwIfError(error);
      const events = (data as ScanEventRow[]).map(rowToEvent).reverse();
      return { events, total: count ?? events.length };
    },

    async page(from, toExclusive, offset, size, withTotal) {
      const { data, error, count } = await inWindow(from, toExclusive, withTotal)
        .order('event_timestamp', { ascending: true })
        .order('id', { ascending: true }) // stable order across pages for equal timestamps
        .range(offset, offset + size - 1);
      throwIfError(error);
      return { events: (data as ScanEventRow[]).map(rowToEvent), total: withTotal ? (count ?? 0) : null };
    },

    async queue() {
      const { data, error } = await db
        .from(SCAN_EVENTS)
        .select('*')
        .eq('queue_state', 'pending')
        .order('event_timestamp', { ascending: true });
      throwIfError(error);
      return (data as ScanEventRow[]).map(rowToEvent);
    },

    async decide(id, approve, userId) {
      if (!userId) throw new DecideError('You are signed out. Sign in again.');
      const now = new Date().toISOString();
      const { data, error } = await db
        .from(SCAN_EVENTS)
        .update({
          queue_state: approve ? 'approved' : 'denied',
          resolution: approve ? 'allow-once' : 'deny',
          resolved_at: now,
          reviewed_by: userId,
          reviewed_at: now,
        })
        .eq('id', id)
        .eq('queue_state', 'pending') // two reviewers can't both decide the same row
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

    async reviewers() {
      const { data, error } = await db.from(REVIEWERS).select('user_id, email');
      throwIfError(error);
      const rows = (data ?? []) as { user_id: string; email: string | null }[];
      return new Map(rows.filter((r) => r.email).map((r) => [r.user_id, r.email!]));
    },
  };
}
