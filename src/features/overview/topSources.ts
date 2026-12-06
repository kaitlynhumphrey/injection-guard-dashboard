import { tierOf, type TierKey } from '../../events/tiers';
import { sourceGroup } from '../../events/source';
import type { ScanEvent } from '../../events/types';

export interface SourceRow {
  /** Host, file name, or "<tool> arguments" (`sourceGroup`). Also the Events search for the row. */
  label: string;
  counts: Record<TierKey, number>;
  total: number;
}

export interface TopSources {
  rows: SourceRow[];
  /** Everything after the top rows, with how many sources it folds together. Null when nothing is left over. */
  other: (SourceRow & { sources: number }) | null;
}

const noCounts = (): Record<TierKey, number> => ({ clean: 0, ask: 0, critical: 0, blocked: 0 });

/** Flagged calls (score > 0) per source, most first. Past `limit`, the rest fold into `other`. */
export function topSources(events: ScanEvent[], limit = 6): TopSources {
  const bySource = new Map<string, SourceRow>();
  for (const e of events) {
    if (e.score === 0) continue;
    const label = sourceGroup(e.sourceUrl, e.tool);
    const row = bySource.get(label) ?? { label, counts: noCounts(), total: 0 };
    row.counts[tierOf(e.score).key]++;
    row.total++;
    bySource.set(label, row);
  }

  const sorted = [...bySource.values()].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
  // An "Other" row that holds a single source would hide its name for nothing.
  if (sorted.length <= limit + 1) return { rows: sorted, other: null };

  const rest = sorted.slice(limit);
  const other = { label: 'Other', counts: noCounts(), total: 0, sources: rest.length };
  for (const r of rest) {
    for (const k of Object.keys(r.counts) as TierKey[]) other.counts[k] += r.counts[k];
    other.total += r.total;
  }
  return { rows: sorted.slice(0, limit), other };
}
