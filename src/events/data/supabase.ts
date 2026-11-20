import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Outcome, QueueState, Resolution, ScanEvent, Signal, SignalKind } from '../types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
// Publishable key only (sb_publishable_...). Never put the secret key in the browser.
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as
  | string
  | undefined;

if (key?.startsWith('sb_secret_')) {
  throw new Error('Refusing to start: a Supabase SECRET key was configured. Use the publishable key.');
}

/** null when no keys are configured: the app then runs on demo data without sign-in. */
export const supabase: SupabaseClient | null =
  url && key && !url.includes('YOUR-PROJECT') ? createClient(url, key) : null;

/** Throw a Supabase error as a plain Error; afterwards TypeScript knows `error` is null. */
export function throwIfError(error: { message: string } | null): asserts error is null {
  if (error) throw new Error(error.message);
}

export const SCAN_EVENTS = 'scan_events';
export const REVIEWERS = 'reviewers';

/** Raw row shape of public.scan_events (see DASHBOARD.md §4). */
export interface ScanEventRow {
  id: string;
  event_timestamp: string;
  created_at: string;
  outcome: Outcome;
  hook_stage: string;
  tool_name: string | null;
  tool_call_id: string | null;
  source_url: string | null;
  payload: string | null;
  requesting_agent: string | null;
  rule_id: string | null;
  rule_category: string | null;
  rule_description: string | null;
  risk_score: number | null;
  signals: Partial<Signal>[] | null;
  resolution: Resolution | null;
  resolved_at: string | null;
  queue_state: QueueState | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  woken_at: string | null;
  consumed_at: string | null;
}

const date = (s: string | null) => (s ? new Date(s) : null);

function sourceLabel(sourceUrl: string | null, tool: string): string {
  if (!sourceUrl) return `${tool} arguments`;
  if (/^https?:\/\//i.test(sourceUrl)) {
    try {
      const u = new URL(sourceUrl);
      return u.host + (u.pathname === '/' ? '' : u.pathname);
    } catch {
      return sourceUrl;
    }
  }
  return sourceUrl.split('/').pop() || sourceUrl;
}

const KINDS: SignalKind[] = ['rule', 'flag', 'judge'];

export function rowToEvent(r: ScanEventRow): ScanEvent {
  const tool = r.tool_name ?? 'unknown';
  const signals: Signal[] = (Array.isArray(r.signals) ? r.signals : [])
    .map((s) => ({
      id: String(s.id ?? 'UNKNOWN'),
      points: Number(s.points ?? 0),
      kind: KINDS.includes(s.kind as SignalKind) ? (s.kind as SignalKind) : 'rule',
      category: String(s.category ?? ''),
      origin: String(s.origin ?? 'n/a'),
      description: String(s.description ?? ''),
    }))
    .sort((a, b) => b.points - a.points);

  return {
    id: r.id,
    at: new Date(r.event_timestamp),
    outcome: r.outcome,
    hook: r.hook_stage,
    tool,
    toolCallId: r.tool_call_id,
    sourceUrl: r.source_url,
    sourceLabel: sourceLabel(r.source_url, tool),
    payload: r.payload,
    agent: r.requesting_agent,
    ruleId: r.rule_id,
    ruleCategory: r.rule_category,
    ruleDescription: r.rule_description,
    score: r.risk_score ?? 0,
    signals,
    resolution: r.resolution,
    resolvedAt: date(r.resolved_at),
    queueState: r.queue_state,
    reviewedBy: r.reviewed_by,
    reviewedAt: date(r.reviewed_at),
    wokenAt: date(r.woken_at),
    consumedAt: date(r.consumed_at),
  };
}
