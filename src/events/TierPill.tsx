import { statusOf, tierOf } from './tiers';
import { fmtDateTime } from './format';
import type { ScanEvent } from './types';
import { Chat, Check, Clock, Shield, X } from '../shared/ui/Icons';

export function TierPill({ score }: { score: number }) {
  const t = tierOf(score);
  return (
    <span className="pill" style={{ color: t.fg, background: t.bg, borderColor: t.bd }}>
      {t.label}
    </span>
  );
}

/** The score in a square tinted with its tier colour (review queue rows). */
export function ScoreBadge({ score }: { score: number }) {
  const t = tierOf(score);
  return (
    <span className="qitem__score" style={{ color: t.fg, background: t.bg, borderColor: t.bd }}>
      {score}
    </span>
  );
}

const ICONS = { x: X, check: Check, clock: Clock, shield: Shield, chat: Chat };

/** "by alex@example.com" under a reviewer-decided status. */
export function ReviewedBy({ label, at }: { label: string; at: Date | null }) {
  return (
    <span className="reviewed-by ellipsis" title={`Reviewed by ${label}${at ? ` at ${fmtDateTime(at)}` : ''}`}>
      by {label}
    </span>
  );
}

export function StatusLabel({ event }: { event: ScanEvent }) {
  const s = statusOf(event);
  const Icon = ICONS[s.icon];
  return (
    <span className="decision" style={{ color: s.color }}>
      <Icon />
      {s.label}
    </span>
  );
}
