import { describe, expect, it } from 'vitest';
import { filterEvents } from './filters';
import { makeEvent, makeSignal } from '../../test/makeEvent';

const events = [
  makeEvent({ id: 'clean', score: 0, sourceLabel: 'notes.md', sourceUrl: '/workspace/notes.md', tool: 'read' }),
  makeEvent({ id: 'url', score: 40, sourceLabel: 'docs.vendor.io/setup', sourceUrl: 'https://docs.vendor.io/setup?ref=Mail' }),
  makeEvent({ id: 'rule', score: 60, ruleId: 'EX-01', sourceLabel: 'a', sourceUrl: 'b' }),
  makeEvent({
    id: 'signal',
    score: 30,
    sourceLabel: 'c',
    sourceUrl: 'd',
    signals: [makeSignal({ id: 'HT-01', category: 'disguise' })],
  }),
];
const ids = (q: string, flaggedOnly = false) => filterEvents(events, { q, flaggedOnly }).map((e) => e.id);

describe('filterEvents', () => {
  it('returns everything, in order, with no filters', () => {
    expect(ids('')).toEqual(['clean', 'url', 'rule', 'signal']);
  });
  it('hides clean events with Flagged Only', () => {
    expect(ids('', true)).toEqual(['url', 'rule', 'signal']);
  });
  it('searches source label, full URL, tool, top rule, and signal id or category, ignoring case', () => {
    expect(ids('NOTES')).toEqual(['clean']);
    expect(ids('ref=mail')).toEqual(['url']);
    expect(ids('read')).toEqual(['clean']);
    expect(ids('ex-01')).toEqual(['rule']);
    expect(ids('ht-01')).toEqual(['signal']);
    expect(ids('disguise')).toEqual(['signal']);
  });
  it('combines search with Flagged Only', () => {
    expect(ids('notes', true)).toEqual([]);
  });
});
