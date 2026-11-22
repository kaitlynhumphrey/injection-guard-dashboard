import type { CSSProperties } from 'react';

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

/** Badge colours for a tier (text, tinted fill, border), for pills, score badges and tier tiles. */
export function tierStyle(t: Tier): CSSProperties {
  return { color: t.fg, background: t.bg, borderColor: t.bd };
}
