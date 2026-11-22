import { describe, expect, it } from 'vitest';
import { bucketize, chooseStep, niceMax } from './timeScale';
import { makeEvent } from '../../../test/makeEvent';

describe('chooseStep', () => {
  it('picks the smallest step that fits the bucket limit', () => {
    const from = new Date('2026-11-14T00:00:00');
    expect(chooseStep(from, new Date('2026-11-15T00:00:00'), 48)).toBe(30);
    expect(chooseStep(from, new Date('2026-11-14T01:00:00'), 48)).toBe(2);
  });
});

describe('bucketize', () => {
  it('counts events per tier in aligned buckets and drops events outside the window', () => {
    const from = new Date('2026-11-14T10:00:00');
    const to = new Date('2026-11-14T11:00:00');
    const events = [
      makeEvent({ id: 'a', at: new Date('2026-11-14T10:05:00'), score: 0 }),
      makeEvent({ id: 'b', at: new Date('2026-11-14T10:20:00'), score: 45 }),
      makeEvent({ id: 'c', at: new Date('2026-11-14T10:22:00'), score: 75 }),
      makeEvent({ id: 'd', at: new Date('2026-11-14T10:50:00'), score: 95 }),
      makeEvent({ id: 'e', at: new Date('2026-11-14T11:00:00'), score: 95 }),
    ];
    const buckets = bucketize(events, from, to, 15);
    expect(buckets).toHaveLength(4);
    expect(buckets.map((b) => b.total)).toEqual([1, 2, 0, 1]);
    expect(buckets[1].counts).toEqual({ clean: 0, ask: 1, critical: 1, blocked: 0 });
    expect(buckets[3].counts.blocked).toBe(1);
  });

  it('keeps day buckets on local midnights across a DST change', () => {
    // America/Denver leaves daylight time on 2026-11-01, so that day is 25 hours long.
    const buckets = bucketize([], new Date('2026-10-31T00:00:00'), new Date('2026-11-03T00:00:00'), 1440);
    expect(buckets).toHaveLength(3);
    for (const b of buckets) expect(b.start.getHours()).toBe(0);
    expect(buckets[1].end.getTime() - buckets[1].start.getTime()).toBe(25 * 60 * 60_000);
  });
});

describe('niceMax', () => {
  it('rounds up to 1, 2 or 5 × 10^n', () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(7)).toBe(10);
    expect(niceMax(23)).toBe(50);
    expect(niceMax(150)).toBe(200);
  });
});
