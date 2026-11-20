import { useEffect, useId, useRef, useState } from 'react';
import { fromLocalInput, localZoneLabel, localZoneShort, toLocalInput, windowOf } from '../lib/range';
import { RANGE_LABELS, type PresetKey, type Range } from '../lib/types';
import { Check, ChevronDown } from './Icons';

const PRESETS = (Object.keys(RANGE_LABELS) as (keyof typeof RANGE_LABELS)[]).filter(
  (k): k is PresetKey => k !== 'custom',
);

/** Compact label for the button, e.g. "Nov 14, 14:00:00 – 16:00:00 MST". */
function customLabel(from: Date, to: Date): string {
  const now = new Date();
  const day = (d: Date) =>
    d.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    });
  const time = (d: Date) =>
    d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const sameDay = from.toDateString() === to.toDateString();
  const span = sameDay
    ? `${day(from)}, ${time(from)} – ${time(to)}`
    : `${day(from)}, ${time(from)} – ${day(to)}, ${time(to)}`;
  return `${span} ${localZoneShort(from)}`;
}

interface Draft {
  from: string; // datetime-local values, viewer's local time
  to: string;
}

/** Start the custom fields from whatever window is showing now. */
function draftFor(range: Range): Draft {
  if (range.key === 'custom') return { from: toLocalInput(range.from), to: toLocalInput(range.to) };
  const now = new Date();
  now.setSeconds(0, 0);
  return { from: toLocalInput(windowOf(range, now).from), to: toLocalInput(now) };
}

/**
 * Range button with a popover: presets on the left apply at once, a custom
 * From/To window on the right applies with Apply. The header never reflows.
 */
export function RangeSelect({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => draftFor(value));
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const toggle = () => {
    if (open) return close();
    setDraft(draftFor(value));
    setOpen(true);
  };

  // Close on a click outside, or Escape anywhere.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const from = fromLocalInput(draft.from);
  const to = fromLocalInput(draft.to);
  const error = !from || !to ? 'Enter both a From and a To time.' : from > to ? 'From must be before To.' : null;

  const pickPreset = (key: PresetKey) => {
    onChange({ key });
    close();
  };
  const apply = () => {
    if (error || !from || !to) return;
    onChange({ key: 'custom', from, to });
    close();
  };

  const label = value.key === 'custom' ? customLabel(value.from, value.to) : RANGE_LABELS[value.key];

  return (
    <div className="range-pop" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="select select--button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={toggle}
      >
        <span>Range</span>
        <strong className="range-pop__value">{label}</strong>
        <ChevronDown />
      </button>

      {open && (
        <div id={panelId} role="dialog" aria-label="Choose a time range" className="range-pop__panel">
          <div className="range-pop__presets" role="group" aria-label="Presets">
            {PRESETS.map((k) => {
              const on = value.key === k;
              return (
                <button
                  key={k}
                  type="button"
                  className={on ? 'range-pop__preset range-pop__preset--on' : 'range-pop__preset'}
                  aria-pressed={on}
                  autoFocus={on}
                  onClick={() => pickPreset(k)}
                >
                  {RANGE_LABELS[k]}
                  {on && <Check />}
                </button>
              );
            })}
          </div>

          <form
            className="range-pop__custom"
            onSubmit={(e) => {
              e.preventDefault();
              apply();
            }}
          >
            <div className="strong small">Custom window</div>
            <label className="range-pop__field">
              <span className="small muted-dark">From</span>
              <input
                type="datetime-local"
                step={1}
                value={draft.from}
                autoFocus={value.key === 'custom'}
                onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))}
              />
            </label>
            <label className="range-pop__field">
              <span className="small muted-dark">To</span>
              <input
                type="datetime-local"
                step={1}
                value={draft.to}
                max={toLocalInput(new Date())}
                onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))}
              />
            </label>
            <div className="muted xsmall">Times in {localZoneLabel(from ?? new Date())}. To includes its whole minute or second.</div>
            {error && draft.from && draft.to && <div role="alert" className="range-pop__error small">{error}</div>}
            <div className="range-pop__actions">
              <button type="button" className="btn btn--ghost" onClick={() => close()}>Cancel</button>
              <button type="submit" className="btn btn--primary" disabled={!!error}>Apply</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
