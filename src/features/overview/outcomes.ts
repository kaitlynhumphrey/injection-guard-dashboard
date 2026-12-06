import { statusOf } from '../../events/status';
import { tierOf, type TierKey } from '../../events/tiers';
import type { QueueState, ScanEvent } from '../../events/types';

export type Tone = 'ok' | 'bad' | 'wait' | 'neutral';

export interface OutcomeNode {
  key: string;
  label: string;
  count: number;
  tone: Tone;
  children: OutcomeNode[];
}

const TONE_OF_STATUS: Record<string, Tone> = {
  'var(--status-ok)': 'ok',
  'var(--status-bad)': 'bad',
  'var(--status-wait)': 'wait',
};
const TONE_ORDER: Tone[] = ['ok', 'bad', 'wait', 'neutral'];

/** Where an asked call was settled (DASHBOARD.md §5). Null queue_state: expired or cancelled before queueing. */
const CHANNELS: { key: string; label: string; states: (QueueState | null)[] }[] = [
  { key: 'chat', label: 'Chat', states: ['prompting', 'answered'] },
  { key: 'review', label: 'Review queue', states: ['pending', 'approved', 'denied', 'consumed'] },
  { key: 'none', label: 'No answer', states: [null] },
];

function node(key: string, label: string, tone: Tone, events: ScanEvent[], children: OutcomeNode[] = []): OutcomeNode {
  return { key, label, tone, count: events.length, children: children.filter((c) => c.count > 0) };
}

/** Leaves under a channel: one per row status (the Events table's labels), good news first. */
function byStatus(parent: string, events: ScanEvent[]): OutcomeNode[] {
  const groups = new Map<string, { tone: Tone; events: ScanEvent[] }>();
  for (const e of events) {
    const s = statusOf(e);
    const g = groups.get(s.label) ?? { tone: TONE_OF_STATUS[s.color] ?? 'neutral', events: [] };
    g.events.push(e);
    groups.set(s.label, g);
  }
  return [...groups.entries()]
    .map(([label, g]) => node(`${parent}:${label}`, label, g.tone, g.events))
    .sort((a, b) => TONE_ORDER.indexOf(a.tone) - TONE_ORDER.indexOf(b.tone) || b.count - a.count);
}

/**
 * What happened to the flagged calls (score > 0): allowed without asking (below 30), asked, or
 * blocked outright (90+). Asked calls split by where they were settled, then by row status.
 */
export function outcomeTree(events: ScanEvent[]): OutcomeNode[] {
  const flagged = events.filter((e) => e.score > 0);
  const inTiers = (...keys: TierKey[]) => flagged.filter((e) => keys.includes(tierOf(e.score).key));
  const asked = inTiers('ask', 'critical');
  const channels = CHANNELS.map((c) => {
    const evs = asked.filter((e) => c.states.includes(e.queueState));
    return node(c.key, c.label, 'neutral', evs, byStatus(c.key, evs));
  });
  return [
    node('allowed', 'Allowed', 'ok', inTiers('clean')),
    node('asked', 'Asked', 'neutral', asked, channels),
    node('blocked', 'Blocked', 'bad', inTiers('blocked')),
  ].filter((n) => n.count > 0);
}
