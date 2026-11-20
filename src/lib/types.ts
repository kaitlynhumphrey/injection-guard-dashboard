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

export type RangeKey = '1h' | '24h' | 'today' | '7d' | '30d' | 'custom';
export type PresetKey = Exclude<RangeKey, 'custom'>;

export const RANGE_LABELS: Record<RangeKey, string> = {
  '1h': 'Last hour',
  '24h': 'Last 24 hours',
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  custom: 'Custom…',
};

/** The preset ranges, in menu order. */
export const PRESET_KEYS = Object.keys(RANGE_LABELS).filter((k): k is PresetKey => k !== 'custom');

/**
 * The time window being viewed. Presets are relative to "now" and stay live.
 * A custom window has fixed ends; `to` is inclusive (see windowOf in lib/range.ts).
 */
export type Range = { key: PresetKey } | { key: 'custom'; from: Date; to: Date };
