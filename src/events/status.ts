import type { ScanEvent } from './types';

/** Top signal id: the plugin's rule_id, else the highest-points signal. */
export function topRule(ev: ScanEvent): string {
  return ev.ruleId ?? ev.signals[0]?.id ?? '—';
}

type StatusIcon = 'x' | 'check' | 'clock' | 'shield' | 'chat';

export type StatusKey =
  | 'needs-review'
  | 'asking'
  | 'approved'
  | 'ran'
  | 'denied-review'
  | 'allowed-chat'
  | 'denied-chat'
  | 'answered-chat'
  | 'expired'
  | 'cancelled'
  | 'blocked'
  | 'pending'
  | 'allowed';

export interface Status {
  /** Stable id, e.g. for the Events Status filter and its URL param. */
  key: StatusKey;
  label: string;
  color: string;
  icon: StatusIcon;
}

// CSS custom properties defined in :root (src/styles/tokens.css)
const GREEN = 'var(--status-ok)';
const RED = 'var(--status-bad)';
const AMBER = 'var(--status-wait)';
const INFO = 'var(--status-info)';

const s = (key: StatusKey, label: string, color: string, icon: StatusIcon): Status => ({ key, label, color, icon });

/** Every row status, in the order the Status filter lists them. */
export const STATUSES: Record<StatusKey, Status> = {
  'needs-review': s('needs-review', 'Needs review', AMBER, 'clock'),
  asking: s('asking', 'Asking in chat', INFO, 'chat'),
  approved: s('approved', 'Approved', GREEN, 'check'),
  ran: s('ran', 'Approved, ran', GREEN, 'check'),
  'denied-review': s('denied-review', 'Denied (review)', RED, 'x'),
  'allowed-chat': s('allowed-chat', 'Allowed in chat', GREEN, 'check'),
  'denied-chat': s('denied-chat', 'Denied in chat', RED, 'x'),
  'answered-chat': s('answered-chat', 'Answered in chat', INFO, 'chat'),
  expired: s('expired', 'Prompt expired', RED, 'clock'),
  cancelled: s('cancelled', 'Cancelled', RED, 'x'),
  blocked: s('blocked', 'Blocked', RED, 'shield'),
  pending: s('pending', 'Pending', AMBER, 'clock'),
  allowed: s('allowed', 'Allowed', GREEN, 'check'),
};

/** One human-readable status per row, from queue_state / outcome / resolution (DASHBOARD.md §5). */
export function statusOf(e: ScanEvent): Status {
  switch (e.queueState) {
    case 'pending':
      return STATUSES['needs-review'];
    case 'prompting':
      return STATUSES.asking;
    case 'approved':
      return STATUSES.approved;
    case 'denied':
      return STATUSES['denied-review'];
    case 'consumed':
      return STATUSES.ran;
    case 'answered':
      return e.resolution === 'deny'
        ? STATUSES['denied-chat']
        : e.resolution === 'allow-once' || e.resolution === 'allow-always'
          ? STATUSES['allowed-chat']
          : STATUSES['answered-chat'];
  }
  // queue_state null: never asked, or a chat prompt that expired/cancelled before queueing.
  if (e.resolution === 'timeout') return STATUSES.expired;
  if (e.resolution === 'cancelled') return STATUSES.cancelled;
  if (e.outcome === 'blocked') return STATUSES.blocked;
  if (e.outcome === 'pending') return STATUSES.pending;
  return STATUSES.allowed;
}
