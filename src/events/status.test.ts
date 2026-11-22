import { describe, expect, it } from 'vitest';
import { statusOf, topRule } from './status';
import { makeEvent, makeSignal } from '../test/makeEvent';

describe('statusOf (DASHBOARD.md §5)', () => {
  const label = (o: Parameters<typeof makeEvent>[0]) => statusOf(makeEvent(o)).label;

  it('maps each queue_state', () => {
    expect(label({ queueState: 'pending' })).toBe('Needs review');
    expect(label({ queueState: 'prompting' })).toBe('Asking in chat');
    expect(label({ queueState: 'approved' })).toBe('Approved');
    expect(label({ queueState: 'denied' })).toBe('Denied (review)');
    expect(label({ queueState: 'consumed' })).toBe('Approved, ran');
  });

  it('uses the resolution for chat answers', () => {
    expect(label({ queueState: 'answered', resolution: 'deny' })).toBe('Denied in chat');
    expect(label({ queueState: 'answered', resolution: 'allow-once' })).toBe('Allowed in chat');
    expect(label({ queueState: 'answered', resolution: 'allow-always' })).toBe('Allowed in chat');
    expect(label({ queueState: 'answered', resolution: null })).toBe('Answered in chat');
  });

  it('falls back to resolution and outcome when nothing was queued', () => {
    expect(label({ resolution: 'timeout' })).toBe('Prompt expired');
    expect(label({ resolution: 'cancelled' })).toBe('Cancelled');
    expect(label({ outcome: 'blocked' })).toBe('Blocked');
    expect(label({ outcome: 'pending' })).toBe('Pending');
    expect(label({ outcome: 'allowed' })).toBe('Allowed');
  });
});

describe('topRule', () => {
  it("prefers the plugin's rule_id, then the top signal", () => {
    expect(topRule(makeEvent({ ruleId: 'EX-01', signals: [makeSignal()] }))).toBe('EX-01');
    expect(topRule(makeEvent({ signals: [makeSignal({ id: 'HT-01' })] }))).toBe('HT-01');
    expect(topRule(makeEvent())).toBe('—');
  });
});
