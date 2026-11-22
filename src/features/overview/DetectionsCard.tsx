import type { Summary } from '../../events/summary';
import type { SignalKind } from '../../events/types';
import { InfoTip } from '../../shared/ui/InfoTip';

/** Bar colour, name and meaning for each signal kind (DASHBOARD.md §7). */
const KINDS: { kind: SignalKind; label: string; color: string; meaning: string }[] = [
  { kind: 'rule', label: 'Rule', color: 'var(--signal-rule)', meaning: 'Suspicious wording matched a known injection pattern.' },
  { kind: 'flag', label: 'Flag', color: 'var(--signal-flag)', meaning: 'Text was hidden or disguised, for example with CSS or zero-width characters.' },
  { kind: 'judge', label: 'Judge', color: 'var(--signal-judge)', meaning: 'The AI judge called it an injection, or failed to check (JUDGE-ERR).' },
];
const KIND_COLOR = Object.fromEntries(KINDS.map((k) => [k.kind, k.color])) as Record<SignalKind, string>;

/** The signals that fired in the window, most frequent first, coloured by kind. */
export function DetectionsCard({ s }: { s: Summary }) {
  const max = Math.max(1, ...s.signals.map((x) => x.count));
  return (
    <div className="card stack">
      <div className="card__head">
        <h2 className="detections__title">
          Detections
          <InfoTip label="What the bar colours mean">
            {KINDS.map((k) => (
              <span key={k.kind} className="info__row">
                <i style={{ background: k.color }} />
                <strong>{k.label}</strong>
                <span>{k.meaning}</span>
              </span>
            ))}
          </InfoTip>
        </h2>
        <div className="detections__key" aria-hidden>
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
