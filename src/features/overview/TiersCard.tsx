import { TIERS, tierStyle, type TierKey } from '../../events/tiers';
import type { Summary } from '../../events/summary';

const TIER_TILES: { key: TierKey; label: string }[] = [
  { key: 'ask', label: 'Warning' },
  { key: 'critical', label: 'Critical' },
  { key: 'blocked', label: 'Blocked' },
];

/** Flagged calls per decision tier, and what reviewers decided. */
export function TiersCard({ s }: { s: Summary }) {
  return (
    <div className="card stack">
      <h2>Decision Tiers</h2>
      <div className="tiers">
        {TIER_TILES.map(({ key, label }) => (
          <div key={key} className="tier" style={tierStyle(TIERS[key])}>
            <span className="tier__n">{s.tiers[key]}</span>
            <span className="tier__l">{label}</span>
          </div>
        ))}
      </div>
      <div className="strong small">Reviewer Decisions</div>
      <dl className="stat-list">
        <div><dt className="muted">Approved, Ran</dt><dd className="strong">{s.reviews.consumed}</dd></div>
        <div><dt className="muted">Approved, Not Used Yet</dt><dd className="strong">{s.reviews.approved}</dd></div>
        <div><dt className="muted">Denied</dt><dd className="strong">{s.reviews.denied}</dd></div>
      </dl>
    </div>
  );
}
