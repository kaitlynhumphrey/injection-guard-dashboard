import { describe, expect, it } from 'vitest';
import { outcomeTree, type OutcomeNode } from './outcomes';
import { makeEvent } from '../../test/makeEvent';

const shape = (nodes: OutcomeNode[]): unknown =>
  nodes.map((n) => (n.children.length ? [n.label, n.count, shape(n.children)] : [n.label, n.count, n.tone]));

describe('outcomeTree', () => {
  const events = [
    makeEvent({ score: 0 }), // clean: left out
    makeEvent({ score: 12 }),
    makeEvent({ score: 95, outcome: 'blocked' }),
    makeEvent({ score: 45, queueState: 'answered', resolution: 'allow-once' }),
    makeEvent({ score: 75, queueState: 'answered', resolution: 'deny' }),
    makeEvent({ score: 50, queueState: 'prompting' }),
    makeEvent({ score: 40, queueState: 'consumed' }),
    makeEvent({ score: 40, queueState: 'consumed' }),
    makeEvent({ score: 80, queueState: 'pending' }),
    makeEvent({ score: 35, resolution: 'cancelled', outcome: 'blocked' }),
    makeEvent({ score: 50, outcome: 'blocked' }), // blocked without asking, below the default block threshold
  ];

  it('splits flagged calls by whether they were asked, then channel, then status', () => {
    expect(shape(outcomeTree(events))).toEqual([
      ['Allowed', 1, 'ok'],
      [
        'Asked',
        7,
        [
          ['Chat', 3, [['Allowed in chat', 1, 'ok'], ['Denied in chat', 1, 'bad'], ['Asking in chat', 1, 'neutral']]],
          ['Review queue', 3, [['Approved, ran', 2, 'ok'], ['Needs review', 1, 'wait']]],
          ['No answer', 1, [['Cancelled', 1, 'bad']]],
        ],
      ],
      ['Blocked', 2, 'blocked'],
    ]);
  });

  it('drops empty branches', () => {
    const tree = outcomeTree([makeEvent({ score: 95, outcome: 'blocked' }), makeEvent({ score: 45, queueState: 'denied' })]);
    expect(shape(tree)).toEqual([
      ['Asked', 1, [['Review queue', 1, [['Denied (review)', 1, 'bad']]]]],
      ['Blocked', 1, 'blocked'],
    ]);
  });

  it('counts every flagged call exactly once, whatever its score', () => {
    const tree = outcomeTree([
      makeEvent({ score: 95, outcome: 'blocked' }),
      makeEvent({ score: 60, outcome: 'blocked' }),
      makeEvent({ score: 40, outcome: 'allowed' }),
      makeEvent({ score: 60, resolution: 'timeout', outcome: 'blocked' }),
      makeEvent({ score: 70, outcome: 'pending' }),
    ]);
    expect(shape(tree)).toEqual([
      ['Allowed', 1, 'ok'],
      ['Asked', 2, [['No answer', 2, [['Prompt expired', 1, 'bad'], ['Pending', 1, 'wait']]]]],
      ['Blocked', 2, 'blocked'],
    ]);
  });
});
