import { statusOf, tierOf } from './tiers';
import type { ScanEvent } from './types';
import { Chat, Check, Clock, Shield, X } from '../shared/ui/Icons';

export function TierPill({ score }: { score: number }) {
  const t = tierOf(score);
  return (
    <span className="pill" style={{ color: t.fg, background: t.bg }}>
      {t.label}
    </span>
  );
}

const ICONS = { x: X, check: Check, clock: Clock, shield: Shield, chat: Chat };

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
