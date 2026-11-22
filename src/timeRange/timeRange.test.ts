import { describe, expect, it } from 'vitest';
import { fromLocalInput, isLive, timeRangeSlug, windowOf } from './timeRange';

describe('windowOf', () => {
  it('makes a custom To with :00 seconds cover the whole minute', () => {
    const to = new Date('2026-11-14T16:00:00');
    const w = windowOf({ key: 'custom', from: new Date('2026-11-14T14:00:00'), to });
    expect(w.toExclusive).toEqual(new Date('2026-11-14T16:01:00'));
  });

  it('makes a custom To with seconds cover just that second', () => {
    const to = new Date('2026-11-14T16:00:05');
    const w = windowOf({ key: 'custom', from: new Date('2026-11-14T14:00:00'), to });
    expect(w.toExclusive).toEqual(new Date('2026-11-14T16:00:06'));
  });

  it('resolves presets against now and leaves them open-ended', () => {
    const now = new Date('2026-11-14T15:30:00');
    expect(windowOf({ key: '1h' }, now)).toEqual({ from: new Date('2026-11-14T14:30:00'), toExclusive: null });
    expect(windowOf({ key: '24h' }, now).from).toEqual(new Date('2026-11-13T15:30:00'));
    expect(windowOf({ key: 'today' }, now).from).toEqual(new Date('2026-11-14T00:00:00'));
    expect(windowOf({ key: '7d' }, now).from).toEqual(new Date('2026-11-08T00:00:00'));
    expect(windowOf({ key: '30d' }, now).from).toEqual(new Date('2026-10-16T00:00:00'));
  });
});

describe('isLive', () => {
  const now = new Date('2026-11-14T15:30:00');
  it('keeps presets live', () => {
    expect(isLive({ key: '7d' }, now)).toBe(true);
  });
  it('stops a custom window that ended in the past', () => {
    expect(isLive({ key: 'custom', from: new Date('2026-11-14T10:00:00'), to: new Date('2026-11-14T11:00:00') }, now)).toBe(false);
  });
  it('keeps a custom window that still reaches now', () => {
    expect(isLive({ key: 'custom', from: new Date('2026-11-14T10:00:00'), to: new Date('2026-11-14T15:30:00') }, now)).toBe(true);
  });
});

describe('timeRangeSlug', () => {
  it('uses the preset name', () => {
    expect(timeRangeSlug({ key: '7d' })).toBe('7d');
  });
  it('writes custom windows in UTC, file-name safe', () => {
    const slug = timeRangeSlug({
      key: 'custom',
      from: new Date('2026-11-14T21:00:00Z'),
      to: new Date('2026-11-14T23:00:00Z'),
    });
    expect(slug).toBe('2026-11-14T2100Z_2026-11-14T2300Z');
  });
});

describe('fromLocalInput', () => {
  it('parses datetime-local values as local time', () => {
    expect(fromLocalInput('2026-11-14T09:30')).toEqual(new Date(2026, 10, 14, 9, 30));
    expect(fromLocalInput('2026-11-14T09:30:15')).toEqual(new Date(2026, 10, 14, 9, 30, 15));
  });
  it('rejects empty or partial input', () => {
    expect(fromLocalInput('')).toBeNull();
    expect(fromLocalInput('2026-11-14')).toBeNull();
  });
});
