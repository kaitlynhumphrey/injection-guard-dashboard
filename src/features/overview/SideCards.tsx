import { TIERS, type TierKey } from '../../events/tiers';
import type { Summary } from '../../events/summary';

const KIND_COLOR = { judge: 'var(--signal-judge)', flag: 'var(--signal-flag)', rule: 'var(--signal-rule)' } as const;

export function SignalsCard({ s }: { s: Summary }) {
  const max = Math.max(1, ...s.signals.map((x) => x.count));
  return (
    <div className="card stack">
      <h2>Signals fired</h2>
      {s.signals.length === 0 && <div className="empty empty--sm">No signals in this range.</div>}
      {s.signals.slice(0, 10).map((sg) => (
        <div key={sg.id} className="signal">
          <div className="signal__row">
            <span>
              <span className="mono strong">{sg.id}</span> <span className="muted">{sg.category}</span>
            </span>
            <span className="strong">{sg.count}</span>
          </div>
          <div className="meter meter--lg">
            <div className="meter__fill" style={{ width: `${(sg.count / max) * 100}%`, background: KIND_COLOR[sg.kind] }} />
          </div>
        </div>
      ))}
    </div>
  );
}

const TIER_TILES: { key: TierKey; label: string }[] = [
  { key: 'ask', label: 'Warning' },
  { key: 'critical', label: 'Critical' },
  { key: 'blocked', label: 'Blocked' },
];

export function TiersCard({ s }: { s: Summary }) {
  return (
    <div className="card stack">
      <h2>Decision tiers</h2>
      <div className="tiers">
        {TIER_TILES.map(({ key, label }) => (
          <div key={key} className="tier" style={{ background: TIERS[key].bg, color: TIERS[key].fg, borderColor: TIERS[key].bd }}>
            <span className="tier__n">{s.tiers[key]}</span>
            <span className="tier__l">{label}</span>
          </div>
        ))}
      </div>
      <div className="strong small">Reviewer decisions</div>
      <div className="facts">
        <div><span className="muted">Approved, ran</span><span className="strong">{s.reviews.consumed}</span></div>
        <div><span className="muted">Approved, not used yet</span><span className="strong">{s.reviews.approved}</span></div>
        <div><span className="muted">Denied</span><span className="strong">{s.reviews.denied}</span></div>
      </div>
    </div>
  );
}
