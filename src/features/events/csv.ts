import { tierOf } from '../../events/tiers';
import { statusOf, topRule } from '../../events/status';
import { argumentsLabel } from '../../events/source';
import { reviewerLabel, type ReviewerEmails } from '../../events/data/useReviewers';
import type { ScanEvent } from '../../events/types';

const HEADER = [
  'event_timestamp', 'agent', 'hook_stage', 'tool', 'source', 'top_rule', 'risk_score', 'tier',
  'outcome', 'queue_state', 'resolution', 'status', 'reviewed_by', 'reviewed_at', 'signals', 'payload',
];

/** One CSV cell. Payloads are attacker-controlled, so text that a spreadsheet would run as a formula is prefixed with '. */
export function csvCell(v: string | number | null) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** The export file's contents: a header row, then one row per event in the order given. */
export function toCsv(events: ScanEvent[], reviewers?: ReviewerEmails): string {
  const rows = events.map((e) => [
    e.at.toISOString(),
    e.agent,
    e.hook,
    e.tool,
    e.sourceUrl ?? argumentsLabel(e.tool),
    topRule(e),
    e.score,
    tierOf(e.score).label,
    e.outcome,
    e.queueState,
    e.resolution,
    statusOf(e).label,
    e.reviewedBy && reviewerLabel(e.reviewedBy, reviewers),
    e.reviewedAt?.toISOString() ?? null,
    e.signals.map((s) => `${s.id}+${s.points}`).join(' '),
    e.payload,
  ]);
  return [HEADER, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}

/** Hand the browser a text file to save. */
export function downloadText(filename: string, text: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
