import { statusOf, tierOf, topRule } from './tiers';
import type { ScanEvent } from './types';

// All times come from Supabase in UTC; toLocale* renders them in the reviewer's local zone.
export const fmtTime = (d: Date) =>
  d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

export const fmtTimeShort = (d: Date) =>
  d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

export const fmtDate = (d: Date) =>
  d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

export const fmtDateTime = (d: Date) =>
  `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${fmtTime(d)}`;

/** Always to the second (for audits); with the date too when events span more than one day. */
export function fmtEventTime(d: Date, multiDay: boolean) {
  return multiDay ? `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${fmtTime(d)}` : fmtTime(d);
}

/** Exact UTC timestamp for hover text, e.g. "2026-11-14T21:00:05.123Z (UTC)". */
export const fmtUtc = (d: Date) => `${d.toISOString()} (UTC)`;

export function fmtAgo(d: Date, now = Date.now()) {
  const s = Math.max(0, Math.round((now - d.getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ${m % 60} min ago`;
  return `${Math.floor(h / 24)} days ago`;
}

function csvCell(v: string | number | null) {
  let s = v == null ? '' : String(v);
  // Payloads are attacker-controlled: stop spreadsheets from running them as formulas.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function downloadCsv(events: ScanEvent[], filename: string) {
  const header = [
    'event_timestamp', 'agent', 'hook_stage', 'tool', 'source', 'top_rule', 'risk_score', 'tier',
    'outcome', 'queue_state', 'resolution', 'status', 'signals', 'payload',
  ];
  const rows = events.map((e) => [
    e.at.toISOString(),
    e.agent,
    e.hook,
    e.tool,
    e.sourceUrl ?? `${e.tool} arguments`,
    topRule(e),
    e.score,
    tierOf(e.score).label,
    e.outcome,
    e.queueState,
    e.resolution,
    statusOf(e).label,
    e.signals.map((s) => `${s.id}+${s.points}`).join(' '),
    e.payload,
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
