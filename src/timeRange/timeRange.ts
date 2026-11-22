

export type TimeRangeKey = '1h' | '24h' | 'today' | '7d' | '30d' | 'custom';
export type PresetKey = Exclude<TimeRangeKey, 'custom'>;

export const TIME_RANGE_LABELS: Record<TimeRangeKey, string> = {
  '1h': 'Last Hour',
  '24h': 'Last 24 Hours',
  today: 'Today',
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  custom: 'Custom…',
};

/** The preset ranges, in menu order. */
export const PRESET_KEYS = Object.keys(TIME_RANGE_LABELS).filter((k): k is PresetKey => k !== 'custom');

/**
 * The time window being viewed. Presets are relative to "now" and stay live.
 * A custom window has fixed ends; `to` is inclusive (see windowOf below).
 */
export type TimeRange = { key: PresetKey } | { key: 'custom'; from: Date; to: Date };

/** Exact query bounds: from is inclusive, toExclusive (when set) is exclusive. */
export interface QueryWindow {
  from: Date;
  toExclusive: Date | null;
}

function presetStart(key: PresetKey, now: Date): Date {
  if (key === '1h') return new Date(now.getTime() - 60 * 60_000);
  if (key === '24h') return new Date(now.getTime() - 24 * 60 * 60_000);
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  if (key === '7d') d.setDate(d.getDate() - 6);
  if (key === '30d') d.setDate(d.getDate() - 29);
  return d;
}

/**
 * Resolve a range to query bounds. Presets are open-ended (up to now).
 * A custom `to` is inclusive of its whole displayed unit: a time with no seconds
 * (e.g. 16:00) covers the whole minute, otherwise the whole second.
 */
export function windowOf(range: TimeRange, now = new Date()): QueryWindow {
  if (range.key !== 'custom') return { from: presetStart(range.key, now), toExclusive: null };
  const step = range.to.getSeconds() === 0 ? 60_000 : 1_000;
  const toStart = Math.floor(range.to.getTime() / 1000) * 1000;
  return { from: range.from, toExclusive: new Date(toStart + step) };
}

/** Presets keep polling. A custom window only polls while it still reaches the present. */
export function isLive(range: TimeRange, now = new Date()): boolean {
  if (range.key !== 'custom') return true;
  return windowOf(range, now).toExclusive!.getTime() > now.getTime();
}

/** Stable React Query key. Presets are resolved at fetch time, so they key on the name only. */
export function timeRangeQueryKey(range: TimeRange): readonly unknown[] {
  return range.key === 'custom'
    ? ['scan_events', 'custom', toUtcParam(range.from), toUtcParam(range.to)]
    : ['scan_events', range.key];
}

/** UTC ISO without milliseconds, e.g. 2026-11-14T21:00:00Z. Used in the URL. */
export function toUtcParam(d: Date): string {
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function parseUtcParam(v: string | null): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Value for <input type="datetime-local" step="1">, in the viewer's local time. */
export function toLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Parse a datetime-local value (local time). Empty or partial input gives null. */
export function fromLocalInput(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v)) return null;
  const d = new Date(v); // no zone suffix, so the spec parses it as local time
  return Number.isNaN(d.getTime()) ? null : d;
}

/** e.g. "MST (UTC−7)" for the viewer's current zone. */
export function localZoneLabel(at = new Date()): string {
  const name = new Intl.DateTimeFormat([], { timeZoneName: 'short' })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')?.value;
  const off = -at.getTimezoneOffset();
  const h = Math.floor(Math.abs(off) / 60);
  const m = Math.abs(off) % 60;
  const utc = `UTC${off < 0 ? '−' : '+'}${h}${m ? `:${pad(m)}` : ''}`;
  // Zones without a short name come back as "GMT+5:30"; don't repeat the offset.
  return name && !/^(GMT|UTC)/.test(name) ? `${name} (${utc})` : utc;
}

/** Short zone for compact labels, e.g. "MST", or "UTC+5:30" where there's no short name. */
export function localZoneShort(at = new Date()): string {
  return localZoneLabel(at).replace(/ \(.*\)$/, '');
}

/** File-name-safe slug, e.g. "7d" or "2026-11-14T2100Z_2026-11-14T2300Z". */
export function timeRangeSlug(range: TimeRange): string {
  if (range.key !== 'custom') return range.key;
  const s = (d: Date) => toUtcParam(d).replace(/:(\d{2}):00Z$/, '$1Z').replace(/:/g, '');
  return `${s(range.from)}_${s(range.to)}`;
}
