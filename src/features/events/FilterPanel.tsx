import { useEffect, useMemo, useState, type CSSProperties, type RefObject } from 'react';
import { STATUSES, topRule, type StatusKey } from '../../events/status';
import { TIERS, type TierKey } from '../../events/tiers';
import type { ScanEvent } from '../../events/types';
import {
  FILTER_COLUMNS,
  clearColumn,
  columnOptions,
  columnSummary,
  isListColumn,
  listValues,
  optionLabel,
  withList,
  type EventFilters,
  type FilterColumn,
  type ListColumn,
  type ReviewerName,
} from './filters';

/** What the panel shows: the "+ Filter" column menu, or one column's filter. */
export type PanelView = 'menu' | FilterColumn;

interface Props {
  view: PanelView;
  id: string;
  panelRef: RefObject<HTMLDivElement>;
  style: CSSProperties;
  /** Every loaded event in the window, for the options and their counts. */
  events: ScanEvent[];
  filters: EventFilters;
  onFilters: (f: EventFilters) => void;
  reviewerName: ReviewerName;
  onView: (view: PanelView) => void;
  onClose: () => void;
}

const TITLES: Record<PanelView, string> = {
  menu: 'Filter by column',
  source: 'Source or URL contains',
  tool: 'Filter by tool',
  rule: 'Filter by top rule',
  score: 'Score between',
  tier: 'Filter by tier',
  status: 'Filter by status',
};

/** The floating panel for the Events filters. Changes apply as they are made. */
export function FilterPanel({ view, id, panelRef, style, events, filters, onFilters, reviewerName, onView, onClose }: Props) {
  // Bumped by Clear so the score fields drop what was typed.
  const [clears, setClears] = useState(0);

  // Move focus into the panel when it opens or switches column.
  useEffect(() => {
    panelRef.current?.querySelector<HTMLElement>('input, button')?.focus();
  }, [panelRef, view]);

  const clear = () => {
    if (view === 'menu') return;
    onFilters(clearColumn(filters, view));
    setClears((n) => n + 1);
  };

  return (
    <div className="popover filter-pop" id={id} ref={panelRef} style={style} role="dialog" aria-label={TITLES[view]}>
      <div className="menu">
        {view !== 'source' && <div className="menu__label">{TITLES[view]}</div>}
        {view === 'menu' &&
          FILTER_COLUMNS.map((c) => (
            <button key={c.key} type="button" className="menu-item" onClick={() => onView(c.key)}>
              <span>{c.label}</span>
              <span className="filter-pop__summary ellipsis">{columnSummary(filters, c.key)}</span>
            </button>
          ))}
        {view !== 'menu' && isListColumn(view) && (
          <OptionList column={view} events={events} filters={filters} onFilters={onFilters} reviewerName={reviewerName} />
        )}
        {view === 'score' && <ScoreFields key={clears} filters={filters} onFilters={onFilters} />}
        {view === 'source' && (
          <label className="filter-pop__field">
            <span className="menu__label">{TITLES.source}</span>
            <input
              type="text"
              className="input mono"
              placeholder="e.g. vendor.io"
              value={filters.source}
              onChange={(e) => onFilters({ ...filters, source: e.target.value })}
            />
          </label>
        )}
        {view !== 'menu' && (
          <div className="filter-pop__foot">
            <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
              Clear
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={onClose}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function OptionList({
  column,
  events,
  filters,
  onFilters,
  reviewerName,
}: {
  column: ListColumn;
  events: ScanEvent[];
  filters: EventFilters;
  onFilters: (f: EventFilters) => void;
  reviewerName: ReviewerName;
}) {
  const options = useMemo(() => columnOptions(events, filters, column, reviewerName), [events, filters, column, reviewerName]);
  // Top Rule shows each rule's category under it.
  const categories = useMemo(() => {
    const m = new Map<string, string>();
    if (column !== 'rule') return m;
    for (const e of events) {
      const rule = topRule(e);
      const category = e.ruleCategory ?? e.signals[0]?.category;
      if (category && !m.has(rule)) m.set(rule, category);
    }
    return m;
  }, [events, column]);
  const selected = listValues(filters, column);
  const toggle = (value: string) =>
    onFilters(withList(filters, column, selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]));
  const mono = column === 'tool' || column === 'rule';

  if (options.length === 0) return <div className="empty empty--sm">Nothing to filter in this range.</div>;
  return (
    <div className="filter-pop__list">
      {options.map((o) => {
        const dot =
          column === 'tier' ? TIERS[o.value as TierKey].bar : column === 'status' ? STATUSES[o.value as StatusKey].color : null;
        const sub = categories.get(o.value);
        return (
          <label key={o.value} className="filter-opt">
            <input type="checkbox" className="checkbox" checked={selected.includes(o.value)} onChange={() => toggle(o.value)} />
            {dot && <span className="filter-opt__dot" style={{ background: dot }} aria-hidden="true" />}
            <span className="filter-opt__text">
              <span className={mono ? 'mono' : undefined}>{optionLabel(column, o.value)}</span>
              {sub && <span className="filter-opt__sub">{sub}</span>}
            </span>
            <span className="filter-opt__count">{o.count.toLocaleString()}</span>
          </label>
        );
      })}
    </div>
  );
}

const PRESETS = [
  { label: 'Any', min: 0, max: 100 },
  { label: 'Warning+', min: 30, max: 100 },
  { label: 'Critical+', min: 70, max: 100 },
  { label: 'Block', min: 90, max: 100 },
];

/** Whole number 0–100, or null. */
const parseScore = (s: string) => (/^\d{1,3}$/.test(s.trim()) && Number(s) <= 100 ? Number(s) : null);

function ScoreFields({ filters, onFilters }: { filters: EventFilters; onFilters: (f: EventFilters) => void }) {
  // What's typed; applied whenever both boxes hold a valid range.
  const [min, setMin] = useState(String(filters.scoreMin));
  const [max, setMax] = useState(String(filters.scoreMax));
  const apply = (lo: string, hi: string) => {
    setMin(lo);
    setMax(hi);
    const a = parseScore(lo);
    const b = parseScore(hi);
    if (a !== null && b !== null && a <= b) onFilters({ ...filters, scoreMin: a, scoreMax: b });
  };
  const invalid = parseScore(min) === null || parseScore(max) === null || Number(min) > Number(max);

  return (
    <>
      <div className="filter-pop__range">
        <label className="filter-pop__field">
          <span className="menu__label">Min</span>
          <input type="number" className="input" min={0} max={100} value={min} onChange={(e) => apply(e.target.value, max)} />
        </label>
        <span className="filter-pop__dash" aria-hidden="true">–</span>
        <label className="filter-pop__field">
          <span className="menu__label">Max</span>
          <input type="number" className="input" min={0} max={100} value={max} onChange={(e) => apply(min, e.target.value)} />
        </label>
      </div>
      {invalid && <div className="filter-pop__hint">Enter whole numbers from 0 to 100, min first.</div>}
      <div className="filter-pop__presets">
        {PRESETS.map((p) => (
          <button key={p.label} type="button" className="btn btn--outline btn--sm" onClick={() => apply(String(p.min), String(p.max))}>
            {p.label} {p.min}–{p.max}
          </button>
        ))}
      </div>
    </>
  );
}
