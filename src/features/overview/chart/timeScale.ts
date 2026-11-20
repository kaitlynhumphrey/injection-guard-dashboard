import { tierOf, type TierKey } from '../../../events/tiers';
import type { ScanEvent } from '../../../events/types';

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/** Candidate tick / bucket sizes, smallest first. Sub-day sizes all divide 24 h. */
const STEPS_MIN = [1, 2, 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440, 2880, 10080];

/** The smallest step (in minutes) that splits [from, to) into at most `max` pieces. */
export function chooseStep(from: Date, to: Date, max: number): number {
  const span = to.getTime() - from.getTime();
  return STEPS_MIN.find((m) => span / (m * MIN) <= Math.max(1, max)) ?? STEPS_MIN[STEPS_MIN.length - 1];
}

/** Start of the step containing `d`, aligned to local clock boundaries (e.g. :00, :15, midnight). */
function floorToStep(d: Date, stepMin: number): Date {
  const out = new Date(d);
  if (stepMin >= 1440) {
    out.setHours(0, 0, 0, 0);
    return out;
  }
  const mins = out.getHours() * 60 + out.getMinutes();
  out.setHours(0, Math.floor(mins / stepMin) * stepMin, 0, 0);
  return out;
}

/** Next boundary after an aligned `d`. Uses local calendar arithmetic, so days survive DST changes. */
function addStep(d: Date, stepMin: number): Date {
  const out = new Date(d);
  if (stepMin >= 1440) out.setDate(out.getDate() + stepMin / 1440);
  else out.setMinutes(out.getMinutes() + stepMin);
  return out;
}

/** Aligned boundaries inside [from, to]. */
export function ticks(from: Date, to: Date, stepMin: number): Date[] {
  const out: Date[] = [];
  let t = floorToStep(from, stepMin);
  if (t < from) t = addStep(t, stepMin);
  for (; t <= to && out.length < 500; t = addStep(t, stepMin)) out.push(t);
  return out;
}

/** Axis label: a date for midnights (when the span crosses days) and day steps, otherwise HH:MM. */
export function fmtTick(d: Date, stepMin: number, multiDay: boolean): string {
  const isMidnight = d.getHours() === 0 && d.getMinutes() === 0;
  if (stepMin >= 1440 || (multiDay && isMidnight)) {
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export interface XTick {
  key: number;
  /** Pixels from the left of the plot. */
  pos: number;
  label: string;
}

/**
 * Labelled time ticks across a plot `plotW` px wide, about one per 64 px, on steps no finer
 * than `minStepMin` (e.g. the bucket size, so labels sit on column edges).
 */
export function timeAxis(from: Date, to: Date, plotW: number, multiDay: boolean, minStepMin = 0): XTick[] {
  const step = Math.max(minStepMin, chooseStep(from, to, Math.max(3, Math.floor(plotW / 64))));
  const t0 = from.getTime();
  const span = Math.max(1, to.getTime() - t0);
  return ticks(from, to, step).map((t) => ({
    key: t.getTime(),
    pos: ((t.getTime() - t0) / span) * plotW,
    label: fmtTick(t, step, multiDay),
  }));
}

export const TIER_ORDER: TierKey[] = ['clean', 'ask', 'critical', 'blocked'];

export interface Bucket {
  start: Date;
  /** Exclusive. */
  end: Date;
  counts: Record<TierKey, number>;
  total: number;
  events: ScanEvent[];
}

/** Split [from, to) into aligned buckets of `stepMin` and count events per tier. Events oldest first. */
export function bucketize(events: ScanEvent[], from: Date, to: Date, stepMin: number): Bucket[] {
  const buckets: Bucket[] = [];
  for (let s = floorToStep(from, stepMin); s < to && buckets.length < 500; ) {
    const e = addStep(s, stepMin);
    buckets.push({ start: s, end: e, counts: { clean: 0, ask: 0, critical: 0, blocked: 0 }, total: 0, events: [] });
    s = e;
  }
  let i = 0;
  for (const ev of events) {
    while (i < buckets.length && ev.at >= buckets[i].end) i++;
    if (i >= buckets.length) break;
    if (ev.at < buckets[i].start) continue;
    const b = buckets[i];
    b.counts[tierOf(ev.score).key]++;
    b.total++;
    b.events.push(ev);
  }
  return buckets;
}

/** A "nice" axis maximum (1, 2 or 5 × 10^n) at or above `v`. */
export function niceMax(v: number): number {
  if (v <= 1) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((m) => m * p).find((n) => n >= v)!;
}

export const isMultiDaySpan = (from: Date, to: Date) => to.getTime() - from.getTime() > DAY || from.toDateString() !== new Date(to.getTime() - 1).toDateString();
