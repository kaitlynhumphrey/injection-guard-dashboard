import { source } from '../../events/data/source';
import { windowOf, type TimeRange } from '../../timeRange/timeRange';
import type { ScanEvent } from '../../events/types';

/** Page size for complete exports. */
const EXPORT_PAGE = 1000;

export interface ExportResult {
  /** Every row in the window, oldest first. */
  events: ScanEvent[];
  /** Row count reported up front, to check the export is complete. */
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
  const events: ScanEvent[] = [];
  let expected: number | null = null;
  // Stop on an empty page rather than a short one: Supabase may cap pages below EXPORT_PAGE.
  for (;;) {
    const page = await source.page(from, end, events.length, EXPORT_PAGE, expected === null);
    if (expected === null) expected = page.total ?? 0;
    if (page.events.length === 0) break;
    events.push(...page.events);
    if (events.length >= expected) break;
  }
  return { events, expected: expected ?? events.length };
}
