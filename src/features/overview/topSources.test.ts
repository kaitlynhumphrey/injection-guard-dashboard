import { describe, expect, it } from 'vitest';
import { topSources } from './topSources';
import { makeEvent } from '../../test/makeEvent';

const at = (url: string | null, score: number, tool = 'web_fetch') => makeEvent({ sourceUrl: url, score, tool });

describe('topSources', () => {
  it('counts flagged calls per host, file or tool, by tier, most first', () => {
    const { rows, other } = topSources([
      at('https://a.com/x', 45),
      at('https://a.com/y', 95),
      at('https://a.com/z', 0), // clean: not counted
      at('/tmp/notes.md', 75, 'read'),
      at(null, 10, 'exec'),
    ]);
    expect(other).toBeNull();
    expect(rows.map((r) => [r.label, r.total])).toEqual([
      ['a.com', 2],
      ['exec arguments', 1],
      ['notes.md', 1],
    ]);
    expect(rows[0].counts).toEqual({ clean: 0, ask: 1, critical: 0, blocked: 1 });
    expect(rows[1].counts.clean).toBe(1);
  });

  it('folds everything past the limit into Other', () => {
    const events = ['a', 'b', 'c', 'd'].flatMap((h, i) => Array.from({ length: 4 - i }, () => at(`https://${h}.com/`, 50)));
    const { rows, other } = topSources(events, 2);
    expect(rows.map((r) => r.label)).toEqual(['a.com', 'b.com']);
    expect(other).toMatchObject({ total: 3, sources: 2, counts: { ask: 3 } });
  });

  it('shows one leftover source by name instead of as Other', () => {
    const { rows, other } = topSources([at('https://a.com/', 50), at('https://b.com/', 50), at('https://c.com/', 50)], 2);
    expect(rows).toHaveLength(3);
    expect(other).toBeNull();
  });
});
