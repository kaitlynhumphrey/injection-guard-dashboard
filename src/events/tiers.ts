import type { ScanEvent } from './types';

/** The plugin's default score thresholds (DASHBOARD.md §6). */
export const THRESHOLDS = { ask: 30, critical: 70, block: 90 } as const;

export type TierKey = 'clean' | 'ask' | 'critical' | 'blocked';

export interface Tier {
  key: TierKey;
  label: string;
  fg: string;
  bg: string;
  /** Badge and tile border. */
  bd: string;
  bar: string;
}

export const TIERS: Record<TierKey, Tier> = {
  blocked: { key: 'blocked', label: 'Block', fg: 'var(--tier-blocked-fg)', bg: 'var(--tier-blocked-bg)', bd: 'var(--tier-blocked-bd)', bar: 'var(--tier-blocked-bar)' },
  critical: { key: 'critical', label: 'Critical', fg: 'var(--tier-critical-fg)', bg: 'var(--tier-critical-bg)', bd: 'var(--tier-critical-bd)', bar: 'var(--tier-critical-bar)' },
  ask: { key: 'ask', label: 'Warning', fg: 'var(--tier-ask-fg)', bg: 'var(--tier-ask-bg)', bd: 'var(--tier-ask-bd)', bar: 'var(--tier-ask-bar)' },
  clean: { key: 'clean', label: 'Clean', fg: 'var(--tier-clean-fg)', bg: 'var(--tier-clean-bg)', bd: 'var(--tier-clean-bd)', bar: 'var(--tier-clean-bar)' },
};

export function tierOf(score: number): Tier {
  if (score >= THRESHOLDS.block) return TIERS.blocked;
  if (score >= THRESHOLDS.critical) return TIERS.critical;
  if (score >= THRESHOLDS.ask) return TIERS.ask;
  return TIERS.clean;
}

/** Top signal id: the plugin's rule_id, else the highest-points signal. */
export function topRule(ev: ScanEvent): string {
  return ev.ruleId ?? ev.signals[0]?.id ?? '—';
}

export type StatusIcon = 'x' | 'check' | 'clock' | 'shield' | 'chat';

export interface Status {
  label: string;
  color: string;
  icon: StatusIcon;
}

// CSS custom properties defined in :root (src/styles/tokens.css)
const GREEN = 'var(--status-ok)';
const RED = 'var(--status-bad)';
const AMBER = 'var(--status-wait)';
const BLUE = 'var(--status-info)';

/** One human-readable status per row, from queue_state / outcome / resolution (DASHBOARD.md §5). */
export function statusOf(e: ScanEvent): Status {
  switch (e.queueState) {
    case 'pending':
      return { label: 'Needs review', color: AMBER, icon: 'clock' };
    case 'prompting':
      return { label: 'Asking in chat', color: BLUE, icon: 'chat' };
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
