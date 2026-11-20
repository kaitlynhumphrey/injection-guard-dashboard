export type SignalKind = 'rule' | 'flag' | 'judge';

export interface Signal {
  id: string; // e.g. 'IO-01', 'JUDGE', 'JUDGE-ERR'
  points: number;
  kind: SignalKind;
  category: string; // e.g. 'instruction_override', 'llm_judge'
  origin: string; // 'raw' | 'visible' | 'attribute' | 'comment' | 'hidden' | 'decoded' | 'n/a'
  /** Untrusted: may contain attacker text. Render as plain text only. */
  description: string;
}

export type Outcome = 'allowed' | 'blocked' | 'pending';

export type QueueState = 'prompting' | 'pending' | 'approved' | 'denied' | 'consumed' | 'answered';

export type Resolution = 'allow-once' | 'allow-always' | 'deny' | 'timeout' | 'cancelled';

export interface ScanEvent {
  id: string;
  at: Date; // event_timestamp
  outcome: Outcome;
  hook: string;
  tool: string;
  toolCallId: string | null;
  /** File path or URL; null for argument scans of other tools. */
  sourceUrl: string | null;
  /** Short label: file name, URL host+path, or "<tool> arguments". */
  sourceLabel: string;
  /** Untrusted: first 500 chars of scanned content. Render as plain text only. */
  payload: string | null;
  agent: string | null;
  ruleId: string | null;
  ruleCategory: string | null;
  /** Untrusted. Render as plain text only. */
  ruleDescription: string | null;
  score: number;
  signals: Signal[];
  resolution: Resolution | null;
  resolvedAt: Date | null;
  queueState: QueueState | null;
  reviewedBy: string | null;
  reviewedAt: Date | null;
  wokenAt: Date | null;
  consumedAt: Date | null;
}

export type RangeKey = 'today' | '7d' | '30d';

export const RANGE_LABELS: Record<RangeKey, string> = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
};
