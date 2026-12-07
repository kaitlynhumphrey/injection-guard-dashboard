import { STATUSES, statusOf, topRule, type StatusKey } from '../../events/status';
import { TIERS, tierOf, type TierKey } from '../../events/tiers';
import type { ScanEvent } from '../../events/types';

/** The Events table columns that have a filter (Time is set by the time range picker). */
export type FilterColumn = 'source' | 'tool' | 'rule' | 'score' | 'tier' | 'status';
/** The columns filtered by picking values from a list. */
export type ListColumn = 'tool' | 'rule' | 'tier' | 'status';

/** Filterable columns in table order, with their header text. */
export const FILTER_COLUMNS: { key: FilterColumn; label: string }[] = [
  { key: 'source', label: 'Source' },
  { key: 'tool', label: 'Tool' },
  { key: 'rule', label: 'Top Rule' },
  { key: 'score', label: 'Score' },
  { key: 'tier', label: 'Tier' },
  { key: 'status', label: 'Status' },
];

export const isListColumn = (c: FilterColumn): c is ListColumn => c !== 'source' && c !== 'score';

export interface EventFilters {
  /** Free-text search over every column. */
  q: string;
  /** Score above 0, as on the Overview. */
  flaggedOnly: boolean;
  /** Source label or URL contains this. */
  source: string;
  tools: string[];
  /** `topRule()` values, '—' for none. */
  rules: string[];
  tiers: TierKey[];
  statuses: StatusKey[];
  scoreMin: number;
  scoreMax: number;
}

export const NO_FILTERS: EventFilters = {
  q: '',
  flaggedOnly: false,
  source: '',
  tools: [],
  rules: [],
  tiers: [],
  statuses: [],
  scoreMin: 0,
  scoreMax: 100,
};

/** Display name for a reviewer id, used by the search. */
export type ReviewerName = (id: string) => string;

const LIST_FIELD = { tool: 'tools', rule: 'rules', tier: 'tiers', status: 'statuses' } as const;

/** The selected values of a list column. */
export function listValues(f: EventFilters, column: ListColumn): string[] {
  return f[LIST_FIELD[column]];
}

/** A copy of `f` with this list column set to `values`. */
export function withList(f: EventFilters, column: ListColumn, values: string[]): EventFilters {
  return { ...f, [LIST_FIELD[column]]: values };
}

/** A copy of `f` with one column's filter removed. */
export function clearColumn(f: EventFilters, column: FilterColumn): EventFilters {
  if (column === 'source') return { ...f, source: '' };
  if (column === 'score') return { ...f, scoreMin: 0, scoreMax: 100 };
  return withList(f, column, []);
}

export function isColumnActive(f: EventFilters, column: FilterColumn): boolean {
  if (column === 'source') return f.source.trim() !== '';
  if (column === 'score') return f.scoreMin > 0 || f.scoreMax < 100;
  return listValues(f, column).length > 0;
}

/** The value an event has in a list column. */
function valueOf(e: ScanEvent, column: ListColumn): string {
  switch (column) {
    case 'tool':
      return e.tool;
    case 'rule':
      return topRule(e);
    case 'tier':
      return tierOf(e.score).key;
    case 'status':
      return statusOf(e).key;
  }
}

function searchText(e: ScanEvent, reviewerName?: ReviewerName): string {
  return [
    e.sourceLabel,
    e.sourceUrl,
    e.tool,
    topRule(e),
    e.ruleCategory,
    ...e.signals.flatMap((s) => [s.id, s.category]),
    tierOf(e.score).label,
    statusOf(e).label,
    e.reviewedBy && reviewerName ? reviewerName(e.reviewedBy) : null,
    e.agent,
  ]
    .filter(Boolean)
    .join('\n')
    .toLowerCase();
}

/** Whether an event passes the filters. `skip` leaves one column's filter out (for that column's counts). */
function matches(e: ScanEvent, f: EventFilters, skip: FilterColumn | null, reviewerName?: ReviewerName): boolean {
  if (f.flaggedOnly && e.score === 0) return false;
  for (const column of ['tool', 'rule', 'tier', 'status'] as const) {
    const values = listValues(f, column);
    if (skip !== column && values.length && !values.includes(valueOf(e, column))) return false;
  }
  if (skip !== 'score' && (e.score < f.scoreMin || e.score > f.scoreMax)) return false;
  const source = f.source.trim().toLowerCase();
  if (skip !== 'source' && source && !`${e.sourceLabel}\n${e.sourceUrl ?? ''}`.toLowerCase().includes(source)) return false;
  const needle = f.q.trim().toLowerCase();
  return !needle || searchText(e, reviewerName).includes(needle);
}

/** The Events table filters. Keeps the input order. Shared by the table and CSV export. */
export function filterEvents(events: ScanEvent[], f: EventFilters, reviewerName?: ReviewerName): ScanEvent[] {
  return events.filter((e) => matches(e, f, null, reviewerName));
}

export interface ColumnOption {
  value: string;
  /** Rows with this value that pass every other filter. */
  count: number;
}

/**
 * The choices for a list column's filter, with counts. Tier lists every tier, highest first;
 * Status lists the statuses in `STATUSES` order. Tool and Top Rule list the values in `events`,
 * most rows first. Statuses, tools and rules no row has are left out unless selected.
 */
export function columnOptions(events: ScanEvent[], f: EventFilters, column: ListColumn, reviewerName?: ReviewerName): ColumnOption[] {
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  for (const e of events) {
    const v = valueOf(e, column);
    seen.add(v);
    if (matches(e, f, column, reviewerName)) counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  const selected = listValues(f, column);
  const option = (value: string) => ({ value, count: counts.get(value) ?? 0 });
  const shown = (v: string) => seen.has(v) || selected.includes(v);
  if (column === 'tier') return (['blocked', 'critical', 'ask', 'clean'] as const).map(option);
  if (column === 'status') return (Object.keys(STATUSES) as StatusKey[]).filter(shown).map(option);
  return [...new Set([...seen, ...selected])]
    .map(option)
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

/** How a list value reads in the filter and its chip. */
export function optionLabel(column: ListColumn, value: string): string {
  if (column === 'tier') return TIERS[value as TierKey]?.label ?? value;
  if (column === 'status') return STATUSES[value as StatusKey]?.label ?? value;
  if (column === 'rule' && value === '—') return '— (no rule)';
  return value;
}

/** A column's filter in a few words, for its chip, or '' when it is off. */
export function columnSummary(f: EventFilters, column: FilterColumn): string {
  if (!isColumnActive(f, column)) return '';
  if (column === 'source') return `contains “${f.source.trim()}”`;
  if (column === 'score') return `${f.scoreMin}–${f.scoreMax}`;
  const names = listValues(f, column).map((v) => optionLabel(column, v));
  return names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
}

// ---- URL: ?q=…&flagged=1&source=…&tool=a,b&rule=…&tier=…&status=…&score=70-100

/** Every search param the filters use. */
export const FILTER_PARAMS = ['q', 'flagged', 'source', 'tool', 'rule', 'tier', 'status', 'score'] as const;

const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);
const clamp = (n: number) => Math.min(100, Math.max(0, n));

export function filtersFromParams(p: URLSearchParams): EventFilters {
  const [lo, hi] = (p.get('score') ?? '').split('-').map((x) => (x.trim() === '' ? NaN : Number(x)));
  const min = Number.isFinite(lo) ? clamp(Math.round(lo)) : 0;
  const max = Number.isFinite(hi) ? clamp(Math.round(hi)) : 100;
  return {
    q: p.get('q') ?? '',
    flaggedOnly: p.get('flagged') === '1',
    source: p.get('source') ?? '',
    tools: list(p.get('tool')),
    rules: list(p.get('rule')),
    tiers: list(p.get('tier')).filter((t): t is TierKey => t in TIERS),
    statuses: list(p.get('status')).filter((s): s is StatusKey => s in STATUSES),
    scoreMin: Math.min(min, max),
    scoreMax: Math.max(min, max),
  };
}

/** The filters as a search-param patch: a value for each one that is on, null for each that is off. */
export function filtersToParams(f: EventFilters): Record<(typeof FILTER_PARAMS)[number], string | null> {
  const join = (xs: string[]) => (xs.length ? xs.join(',') : null);
  return {
    q: f.q || null,
    flagged: f.flaggedOnly ? '1' : null,
    source: f.source || null,
    tool: join(f.tools),
    rule: join(f.rules),
    tier: join(f.tiers),
    status: join(f.statuses),
    score: isColumnActive(f, 'score') ? `${f.scoreMin}-${f.scoreMax}` : null,
  };
}
