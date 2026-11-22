import { useId } from 'react';
import { TIERS, type TierKey } from '../../events/tiers';
import type { Summary } from '../../events/summary';
import type { SignalKind } from '../../events/types';
import { usePopover } from '../../shared/ui/usePopover';
import { Info } from '../../shared/ui/Icons';

/** Bar colour, name and meaning for each signal kind (DASHBOARD.md §7). */
const KINDS: { kind: SignalKind; label: string; color: string; meaning: string }[] = [
  { kind: 'rule', label: 'Rule', color: 'var(--signal-rule)', meaning: 'Suspicious wording matched a known injection pattern.' },
  { kind: 'flag', label: 'Flag', color: 'var(--signal-flag)', meaning: 'Text was hidden or disguised, for example with CSS or zero-width characters.' },
  { kind: 'judge', label: 'Judge', color: 'var(--signal-judge)', meaning: 'The AI judge called it an injection, or failed to check (JUDGE-ERR).' },
];
const KIND_COLOR = Object.fromEntries(KINDS.map((k) => [k.kind, k.color])) as Record<SignalKind, string>;

/**
 * Info button beside the card title. Hover or keyboard focus shows what each kind means;
 * a click pins it open (for touch), and Escape or an outside click closes it.
 */
function SignalKindsInfo() {
  const { open, rootRef, triggerProps } = usePopover();
  const tipId = useId();
  return (
    <span className="info" ref={rootRef}>
      <button
        type="button"
        className="info__btn"
        aria-label="What the bar colours mean"
        aria-describedby={tipId}
        {...triggerProps}
        aria-controls={tipId}
      >
        <Info />
      </button>
      <span id={tipId} role="tooltip" className={open ? 'info__tip info__tip--open' : 'info__tip'}>
        {KINDS.map((k) => (
          <span key={k.kind} className="info__row">
            <i style={{ background: k.color }} />
            <strong>{k.label}</strong>
            <span>{k.meaning}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

export function SignalsCard({ s }: { s: Summary }) {
  const max = Math.max(1, ...s.signals.map((x) => x.count));
  return (
    <div className="card stack">
      <div className="card__head">
        <h2 className="signals__title">
          Detections <SignalKindsInfo />
        </h2>
        <div className="signal-key" aria-hidden>
          {KINDS.map((k) => (
            <span key={k.kind}><i style={{ background: k.color }} />{k.label}</span>
          ))}
        </div>
      </div>
      {s.signals.length === 0 && <div className="empty empty--sm">No detections in this range.</div>}
      {s.signals.slice(0, 10).map((sg) => (
        <div key={sg.id} className="signal">
          <div className="signal__row">
            <span>
              <span className="mono strong">{sg.id}</span> <span className="muted">{sg.category}</span>
              <span className="sr-only"> ({sg.kind})</span>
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
      <h2>Decision Tiers</h2>
      <div className="tiers">
        {TIER_TILES.map(({ key, label }) => (
          <div key={key} className="tier" style={{ background: TIERS[key].bg, color: TIERS[key].fg, borderColor: TIERS[key].bd }}>
            <span className="tier__n">{s.tiers[key]}</span>
            <span className="tier__l">{label}</span>
          </div>
        ))}
      </div>
      <div className="strong small">Reviewer Decisions</div>
      <div className="facts">
        <div><span className="muted">Approved, Ran</span><span className="strong">{s.reviews.consumed}</span></div>
        <div><span className="muted">Approved, Not Used Yet</span><span className="strong">{s.reviews.approved}</span></div>
        <div><span className="muted">Denied</span><span className="strong">{s.reviews.denied}</span></div>
      </div>
    </div>
  );
}
