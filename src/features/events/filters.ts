import { topRule } from '../../events/status';
import type { ScanEvent } from '../../events/types';

export interface EventFilters {
  q: string;
  flaggedOnly: boolean;
}

/** The Events table filters. Keeps the input order. Shared by the table and CSV export. */
export function filterEvents(events: ScanEvent[], { q, flaggedOnly }: EventFilters): ScanEvent[] {
  const needle = q.trim().toLowerCase();
  return events.filter((e) => {
    if (flaggedOnly && e.score === 0) return false;
    if (!needle) return true;
    return (
      e.sourceLabel.toLowerCase().includes(needle) ||
      (e.sourceUrl ?? '').toLowerCase().includes(needle) ||
      e.tool.toLowerCase().includes(needle) ||
      topRule(e).toLowerCase().includes(needle) ||
      e.signals.some((s) => s.id.toLowerCase().includes(needle) || s.category.toLowerCase().includes(needle))
    );
  });
}
