import { tierOf, type TierKey } from './tiers';
import type { ScanEvent, SignalKind } from './types';

interface SignalCount {
  id: string;
  category: string;
  kind: SignalKind;
  count: number;
}

export interface Summary {
  total: number;
  flagged: number; // risk_score > 0
  flaggedTools: string[];
  avgScore: number | null;
  peak: ScanEvent | null;
  judgeErrors: number;
  judgeErrorPoints: number | null;
  judgedReads: number;
  latestJudgeError: string | null;
  signals: SignalCount[];
  tiers: Record<TierKey, number>;
  reviews: { approved: number; consumed: number; denied: number };
}

export function summarize(events: ScanEvent[]): Summary {
  const flagged = events.filter((e) => e.score > 0);
  const tiers: Record<TierKey, number> = { clean: 0, ask: 0, critical: 0, blocked: 0 };
  const reviews = { approved: 0, consumed: 0, denied: 0 };
  const sig = new Map<string, SignalCount>();
  let judgeErrors = 0;
  let judgeErrorPoints: number | null = null;
  let judgedReads = 0;
  let latestJudgeError: { at: number; desc: string } | null = null;

  for (const e of events) {
    tiers[tierOf(e.score).key]++;
    if (e.queueState === 'approved' || e.queueState === 'consumed' || e.queueState === 'denied') {
      reviews[e.queueState]++;
    }
    if (e.signals.some((s) => s.kind === 'judge')) judgedReads++;
    for (const s of e.signals) {
      const c = sig.get(s.id) ?? { id: s.id, category: s.category, kind: s.kind, count: 0 };
      c.count++;
      sig.set(s.id, c);
      if (s.id === 'JUDGE-ERR') {
        judgeErrors++;
        judgeErrorPoints ??= s.points;
        const at = e.at.getTime();
        if (!latestJudgeError || at > latestJudgeError.at) latestJudgeError = { at, desc: s.description };
      }
    }
  }

  return {
    total: events.length,
    flagged: flagged.length,
    flaggedTools: [...new Set(flagged.map((e) => e.tool))],
    avgScore: flagged.length ? Math.round(flagged.reduce((n, e) => n + e.score, 0) / flagged.length) : null,
    peak: peakEvent(events),
    judgeErrors,
    judgeErrorPoints,
    judgedReads,
    latestJudgeError: latestJudgeError?.desc ?? null,
    signals: [...sig.values()].sort((a, b) => b.count - a.count),
    tiers,
    reviews,
  };
}

/** The highest-scoring flagged event (the first one, on a tie), or null when nothing was flagged. */
export function peakEvent(events: ScanEvent[]): ScanEvent | null {
  return events.reduce<ScanEvent | null>((a, b) => (b.score > 0 && (!a || b.score > a.score) ? b : a), null);
}

/** True when the events (oldest first) span more than one calendar day. */
export function isMultiDay(events: ScanEvent[]): boolean {
  if (events.length < 2) return false;
  return events[0].at.toDateString() !== events[events.length - 1].at.toDateString();
}

/** The agent on the newest event. */
export function latestAgent(events: ScanEvent[]): string | null {
  const latest = events.reduce<ScanEvent | null>((a, b) => (!a || b.at > a.at ? b : a), null);
  return latest?.agent ?? null;
}
