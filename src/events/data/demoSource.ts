import type { DataSource } from './dataSource';
import { DEMO_REVIEWERS, demoDecide, demoEvents } from './demoData';
import type { ScanEvent } from '../types';

/** The same window definition as supabaseSource, over the in-memory demo rows (oldest first). */
function inWindow(from: Date, toExclusive: Date | null): ScanEvent[] {
  return demoEvents().filter((e) => e.at >= from && (!toExclusive || e.at < toExclusive));
}

/** Seeded in-memory data for running without Supabase keys. Decisions change the in-memory rows. */
export const demoSource: DataSource = {
  async window(from, toExclusive, limit) {
    const all = inWindow(from, toExclusive);
    return { events: all.slice(-limit), total: all.length };
  },
  async page(from, toExclusive, offset, size, withTotal) {
    const all = inWindow(from, toExclusive);
    return { events: all.slice(offset, offset + size), total: withTotal ? all.length : null };
  },
  async queue() {
    return demoEvents().filter((e) => e.queueState === 'pending');
  },
  async decide(id, approve) {
    return demoDecide(id, approve) ? 'ok' : 'already-decided';
  },
  async reviewers() {
    return new Map(Object.entries(DEMO_REVIEWERS));
  },
};
