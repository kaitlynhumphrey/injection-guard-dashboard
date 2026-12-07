import { useState } from 'react';
import { fetchAllEvents } from './exportEvents';
import { filterEvents, type EventFilters } from './filters';
import { downloadText, toCsv } from './csv';
import { reviewerLabel, useReviewerEmails } from '../../events/data/useReviewers';
import { timeRangeSlug, type TimeRange } from '../../timeRange/timeRange';
import { useNotice } from '../../shared/notice';

/**
 * Export CSV for the Events tab: fetches every row in the window (not just the loaded ones),
 * applies the table filters, saves the file, and reports the result as a notice.
 */
export function useCsvExport(range: TimeRange, filters: EventFilters) {
  const reviewers = useReviewerEmails();
  const onNotice = useNotice();
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { events: all, expected } = await fetchAllEvents(range);
      const rows = filterEvents(all, filters, (id) => reviewerLabel(id, reviewers)).reverse(); // newest first, like the table
      downloadText(`injection-guard_${timeRangeSlug(range)}.csv`, toCsv(rows, reviewers));
      if (all.length < expected) {
        onNotice({
          tone: 'warn',
          text: `Export may be incomplete: received ${all.length.toLocaleString()} of ${expected.toLocaleString()} events. Try again or narrow the range.`,
        });
      } else {
        const filteredNote = rows.length < all.length ? ` (filtered from ${all.length.toLocaleString()})` : '';
        onNotice({ tone: 'ok', text: `Exported ${rows.length.toLocaleString()} events${filteredNote}.` });
      }
    } catch (err) {
      onNotice({ tone: 'error', text: `Export failed: ${(err as Error).message}` });
    } finally {
      setExporting(false);
    }
  };

  return { exporting, exportCsv };
}
