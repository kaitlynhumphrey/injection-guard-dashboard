import { describe, expect, it } from 'vitest';
import {
  NO_FILTERS,
  clearColumn,
  columnOptions,
  columnSummary,
  filterEvents,
  filtersFromParams,
  filtersToParams,
  type EventFilters,
} from './filters';
import { makeEvent, makeSignal } from '../../test/makeEvent';

const events = [
  makeEvent({ id: 'clean', score: 0, sourceLabel: 'notes.md', sourceUrl: '/workspace/notes.md', tool: 'read' }),
  makeEvent({ id: 'url', score: 40, sourceLabel: 'docs.vendor.io/setup', sourceUrl: 'https://docs.vendor.io/setup?ref=Mail' }),
  makeEvent({ id: 'rule', score: 75, ruleId: 'EX-01', ruleCategory: 'exfiltration', sourceLabel: 'a', sourceUrl: 'b', queueState: 'pending' }),
  makeEvent({
    id: 'signal',
    score: 12,
    sourceLabel: 'c',
    sourceUrl: 'd',
    signals: [makeSignal({ id: 'HT-01', category: 'disguise' })],
  }),
  makeEvent({ id: 'reviewed', score: 80, ruleId: 'IO-01', queueState: 'approved', reviewedBy: 'u1', agent: 'helper', tool: 'exec' }),
  makeEvent({ id: 'blocked', score: 95, ruleId: 'EX-01', outcome: 'blocked', tool: 'exec' }),
];
const run = (f: Partial<EventFilters>) =>
  filterEvents(events, { ...NO_FILTERS, ...f }, (id) => (id === 'u1' ? 'sam@example.com' : id)).map((e) => e.id);

describe('filterEvents', () => {
  it('returns everything, in order, with no filters', () => {
    expect(run({})).toEqual(['clean', 'url', 'rule', 'signal', 'reviewed', 'blocked']);
  });
  it('hides score-0 events with Flagged Only, keeping clean-tier scores above 0', () => {
    expect(run({ flaggedOnly: true })).toEqual(['url', 'rule', 'signal', 'reviewed', 'blocked']);
  });
  it('searches every column, ignoring case', () => {
    expect(run({ q: 'NOTES' })).toEqual(['clean']);
    expect(run({ q: 'ref=mail' })).toEqual(['url']);
    expect(run({ q: 'read' })).toEqual(['clean']);
    expect(run({ q: 'ex-01' })).toEqual(['rule', 'blocked']);
    expect(run({ q: 'exfiltration' })).toEqual(['rule']);
    expect(run({ q: 'ht-01' })).toEqual(['signal']);
    expect(run({ q: 'disguise' })).toEqual(['signal']);
    expect(run({ q: 'critical' })).toEqual(['rule', 'reviewed']);
    expect(run({ q: 'needs review' })).toEqual(['rule']);
    expect(run({ q: 'sam@' })).toEqual(['reviewed']);
    expect(run({ q: 'helper' })).toEqual(['reviewed']);
  });
  it('filters each column', () => {
    expect(run({ source: 'VENDOR' })).toEqual(['url']);
    expect(run({ source: 'workspace' })).toEqual(['clean']);
    expect(run({ tools: ['exec', 'read'] })).toEqual(['clean', 'reviewed', 'blocked']);
    expect(run({ rules: ['EX-01'] })).toEqual(['rule', 'blocked']);
    expect(run({ rules: ['—'] })).toEqual(['clean', 'url']);
    expect(run({ tiers: ['blocked', 'ask'] })).toEqual(['url', 'blocked']);
    expect(run({ statuses: ['needs-review', 'blocked'] })).toEqual(['rule', 'blocked']);
    expect(run({ scoreMin: 40, scoreMax: 80 })).toEqual(['url', 'rule', 'reviewed']);
  });
  it('ANDs columns together and ORs values within one', () => {
    expect(run({ tools: ['exec'], tiers: ['critical'] })).toEqual(['reviewed']);
    expect(run({ q: 'notes', flaggedOnly: true })).toEqual([]);
  });
});

describe('columnOptions', () => {
  it('counts each value against every other filter but its own', () => {
    const f = { ...NO_FILTERS, tools: ['exec'], tiers: ['blocked' as const] };
    expect(columnOptions(events, f, 'tool')).toEqual([
      { value: 'exec', count: 1 },
      { value: 'read', count: 0 },
      { value: 'web_fetch', count: 0 },
    ]);
    expect(columnOptions(events, f, 'tier')).toEqual([
      { value: 'blocked', count: 1 },
      { value: 'critical', count: 1 },
      { value: 'ask', count: 0 },
      { value: 'clean', count: 0 },
    ]);
  });
  it('lists statuses in order, only those present or selected', () => {
    const opts = columnOptions(events, { ...NO_FILTERS, statuses: ['expired'] }, 'status').map((o) => o.value);
    expect(opts).toEqual(['needs-review', 'approved', 'expired', 'blocked', 'allowed']);
  });
  it('keeps a selected tool even when no row has it', () => {
    expect(columnOptions(events, { ...NO_FILTERS, tools: ['write'] }, 'tool').map((o) => o.value)).toContain('write');
  });
});

describe('columnSummary and clearColumn', () => {
  it('summarises each column, or gives "" when off', () => {
    const f = { ...NO_FILTERS, tiers: ['critical' as const, 'blocked' as const, 'ask' as const], scoreMin: 70, source: ' io ' };
    expect(columnSummary(f, 'tier')).toBe('Critical, Block +1');
    expect(columnSummary(f, 'score')).toBe('70–100');
    expect(columnSummary(f, 'source')).toBe('contains “io”');
    expect(columnSummary(f, 'tool')).toBe('');
    expect(columnSummary({ ...NO_FILTERS, rules: ['—'] }, 'rule')).toBe('— (no rule)');
  });
  it('clears one column only', () => {
    const f = { ...NO_FILTERS, tools: ['exec'], scoreMin: 30 };
    expect(clearColumn(f, 'score')).toEqual({ ...NO_FILTERS, tools: ['exec'] });
    expect(clearColumn(f, 'tool')).toEqual({ ...NO_FILTERS, scoreMin: 30 });
  });
});

describe('filters in the URL', () => {
  it('round-trips every filter', () => {
    const f: EventFilters = {
      q: 'a b',
      flaggedOnly: true,
      source: 'vendor',
      tools: ['exec', 'read'],
      rules: ['EX-01', '—'],
      tiers: ['critical'],
      statuses: ['needs-review'],
      scoreMin: 30,
      scoreMax: 89,
    };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filtersToParams(f))) if (v) params.set(k, v);
    expect(filtersFromParams(params)).toEqual(f);
  });
  it('writes nothing for no filters', () => {
    expect(Object.values(filtersToParams(NO_FILTERS)).every((v) => v === null)).toBe(true);
  });
  it('reads the Overview links and drops bad values', () => {
    expect(filtersFromParams(new URLSearchParams('q=notes.md&flagged=1'))).toEqual({ ...NO_FILTERS, q: 'notes.md', flaggedOnly: true });
    const bad = filtersFromParams(new URLSearchParams('tier=critical,nope&status=zzz&score=90-20'));
    expect(bad).toEqual({ ...NO_FILTERS, tiers: ['critical'], scoreMin: 20, scoreMax: 90 });
    expect(filtersFromParams(new URLSearchParams('score=abc-150'))).toEqual({ ...NO_FILTERS, scoreMax: 100 });
  });
});
