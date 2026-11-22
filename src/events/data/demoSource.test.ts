import { describe, expect, it } from 'vitest';
import { demoSource } from './demoSource';

const all = { from: new Date(0), to: null };

describe('demoSource', () => {
  it('window returns the newest rows, oldest first, with the full total', async () => {
    const { events: every, total } = await demoSource.window(all.from, all.to, 100_000);
    const { events } = await demoSource.window(all.from, all.to, 5);
    expect(total).toBe(every.length);
    expect(events).toHaveLength(5);
    expect(events.map((e) => e.id)).toEqual(every.slice(-5).map((e) => e.id));
    expect(events[0].at.getTime()).toBeLessThanOrEqual(events[4].at.getTime());
  });

  it('page walks the same window in order, reporting the total only when asked', async () => {
    const first = await demoSource.page(all.from, all.to, 0, 10, true);
    const second = await demoSource.page(all.from, all.to, 10, 10, false);
    const { events: every, total } = await demoSource.window(all.from, all.to, 100_000);
    expect(first.total).toBe(total);
    expect(second.total).toBeNull();
    expect([...first.events, ...second.events].map((e) => e.id)).toEqual(every.slice(0, 20).map((e) => e.id));
  });

  it('decide changes a pending row once, then reports it as already decided', async () => {
    const [pending] = await demoSource.queue();
    expect(pending).toBeDefined();
    expect(await demoSource.decide(pending.id, true, null)).toBe('ok');
    expect(await demoSource.decide(pending.id, false, null)).toBe('already-decided');
    expect((await demoSource.queue()).some((e) => e.id === pending.id)).toBe(false);
  });

  it('knows the demo reviewers', async () => {
    expect((await demoSource.reviewers()).get('demo-reviewer')).toBe('alex@example.com');
  });
});
