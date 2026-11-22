import { describe, expect, it } from 'vitest';
import { isMultiDay, latestAgent, summarize } from './summary';
import { makeEvent, makeSignal } from '../test/makeEvent';

const judgeErr = (description: string) => makeSignal({ id: 'JUDGE-ERR', kind: 'judge', category: 'llm_judge', points: 30, description });

const events = [
  makeEvent({ id: 'clean', at: new Date('2026-11-14T09:00:00'), score: 0 }),
  makeEvent({
    id: 'warn',
    at: new Date('2026-11-14T10:00:00'),
    score: 45,
    queueState: 'approved',
    signals: [makeSignal(), judgeErr('first failure')],
  }),
  makeEvent({
    id: 'crit',
    at: new Date('2026-11-14T11:00:00'),
    score: 75,
    queueState: 'denied',
    tool: 'read',
    signals: [makeSignal(), judgeErr('latest failure')],
  }),
  makeEvent({ id: 'block', at: new Date('2026-11-14T08:00:00'), score: 95, queueState: 'consumed', agent: 'scout' }),
];

describe('summarize', () => {
  const s = summarize(events);

  it('counts totals, flagged calls and tiers', () => {
    expect(s.total).toBe(4);
    expect(s.flagged).toBe(3);
    expect(s.flaggedTools.sort()).toEqual(['read', 'web_fetch']);
    expect(s.tiers).toEqual({ clean: 1, ask: 1, critical: 1, blocked: 1 });
    expect(s.avgScore).toBe(Math.round((45 + 75 + 95) / 3));
  });

  it('counts reviewer decisions', () => {
    expect(s.reviews).toEqual({ approved: 1, consumed: 1, denied: 1 });
  });

  it('counts judge errors and keeps the latest description', () => {
    expect(s.judgeErrors).toBe(2);
    expect(s.judgeErrorPoints).toBe(30);
    expect(s.judgedReads).toBe(2);
    expect(s.latestJudgeError).toBe('latest failure');
  });

  it('ranks signals by how often they fired', () => {
    expect(s.signals.map((x) => [x.id, x.count])).toEqual([
      ['IO-01', 2],
      ['JUDGE-ERR', 2],
    ]);
  });

  it('picks the highest-scoring flagged event as the peak', () => {
    expect(s.peak?.id).toBe('block');
  });

  it('has no peak or average without flagged events', () => {
    const empty = summarize([makeEvent()]);
    expect(empty.peak).toBeNull();
    expect(empty.avgScore).toBeNull();
  });
});

describe('isMultiDay and latestAgent', () => {
  it('detects windows that span several days', () => {
    expect(isMultiDay(events.slice(0, 2))).toBe(false);
    expect(isMultiDay([events[0], makeEvent({ at: new Date('2026-11-15T09:00:00') })])).toBe(true);
  });
  it('takes the agent from the newest event', () => {
    expect(latestAgent(events)).toBe('main');
  });
});
