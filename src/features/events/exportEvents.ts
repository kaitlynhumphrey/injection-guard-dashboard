import { demoInWindow, windowQuery } from '../../events/data/eventWindow';
import { windowOf } from '../../timeRange/timeRange';
import { rowToEvent, supabase, throwIfError, type ScanEventRow } from '../../events/data/supabase';
import type { TimeRange } from '../../timeRange/timeRange';
import type { ScanEvent } from '../../events/types';

/** Page size for complete exports. */
const EXPORT_PAGE = 1000;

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
export async function fetchAllEvents(range: TimeRange): Promise<ExportResult> {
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
    throwIfError(error);
    if (expected === null) expected = count ?? 0;
    if (data.length === 0) break;
    events.push(...(data as ScanEventRow[]).map(rowToEvent));
    if (events.length >= expected) break;
  }
  return { events, expected: expected ?? events.length };
}
