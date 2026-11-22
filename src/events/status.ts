import type { ScanEvent } from './types';

/** Top signal id: the plugin's rule_id, else the highest-points signal. */
export function topRule(ev: ScanEvent): string {
  return ev.ruleId ?? ev.signals[0]?.id ?? '—';
}

type StatusIcon = 'x' | 'check' | 'clock' | 'shield' | 'chat';

export interface Status {
  label: string;
  color: string;
  icon: StatusIcon;
}

// CSS custom properties defined in :root (src/styles/tokens.css)
const GREEN = 'var(--status-ok)';
const RED = 'var(--status-bad)';
const AMBER = 'var(--status-wait)';
const INFO = 'var(--status-info)';

/** One human-readable status per row, from queue_state / outcome / resolution (DASHBOARD.md §5). */
export function statusOf(e: ScanEvent): Status {
  switch (e.queueState) {
    case 'pending':
      return { label: 'Needs review', color: AMBER, icon: 'clock' };
    case 'prompting':
      return { label: 'Asking in chat', color: INFO, icon: 'chat' };
    case 'approved':
      return { label: 'Approved', color: GREEN, icon: 'check' };
    case 'denied':
      return { label: 'Denied (review)', color: RED, icon: 'x' };
    case 'consumed':
      return { label: 'Approved, ran', color: GREEN, icon: 'check' };
    case 'answered':
      return e.resolution === 'deny'
        ? { label: 'Denied in chat', color: RED, icon: 'x' }
        : e.resolution === 'allow-once' || e.resolution === 'allow-always'
          ? { label: 'Allowed in chat', color: GREEN, icon: 'check' }
          : { label: 'Answered in chat', color: AMBER, icon: 'chat' };
  }
  // queue_state null: never asked, or a chat prompt that expired/cancelled before queueing.
  if (e.resolution === 'timeout') return { label: 'Prompt expired', color: RED, icon: 'clock' };
  if (e.resolution === 'cancelled') return { label: 'Cancelled', color: RED, icon: 'x' };
  if (e.outcome === 'blocked') return { label: 'Blocked', color: RED, icon: 'shield' };
  if (e.outcome === 'pending') return { label: 'Pending', color: AMBER, icon: 'clock' };
  return { label: 'Allowed', color: GREEN, icon: 'check' };
}
