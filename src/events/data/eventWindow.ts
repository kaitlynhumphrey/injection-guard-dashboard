import { demoEvents } from './demoData';
import { SCAN_EVENTS, supabase } from './supabase';
import type { ScanEvent } from '../types';

/**
 * The one definition of "rows in this window" (from inclusive, toExclusive exclusive), shared by
 * the on-screen view and the CSV export so the two can never disagree. Requires `supabase`.
 */
export function windowQuery(from: Date, toExclusive: Date | null, count?: 'exact') {
  let q = supabase!.from(SCAN_EVENTS).select('*', count ? { count } : undefined).gte('event_timestamp', from.toISOString());
  if (toExclusive) q = q.lt('event_timestamp', toExclusive.toISOString());
  return q;
}

/** The same window over the in-memory demo data. */
export function demoInWindow(from: Date, toExclusive: Date | null): ScanEvent[] {
  return demoEvents().filter((e) => e.at >= from && (!toExclusive || e.at < toExclusive));
}
