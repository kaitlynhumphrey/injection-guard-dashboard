import { useState } from 'react';
import { usePopover } from '../shared/ui/usePopover';
import { fromLocalInput, localZoneLabel, localZoneShort, toLocalInput, windowOf } from './timeRange';
import { PRESET_KEYS, TIME_RANGE_LABELS, type PresetKey, type TimeRange } from './timeRange';
import { Calendar, Check, ChevronDown } from '../shared/ui/Icons';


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
function draftFor(range: TimeRange): Draft {
  if (range.key === 'custom') return { from: toLocalInput(range.from), to: toLocalInput(range.to) };
  const now = new Date();
  now.setSeconds(0, 0);
  return { from: toLocalInput(windowOf(range, now).from), to: toLocalInput(now) };
}

/**
 * Time range button with a popover: presets apply at once; "Custom…" reveals a
 * From/To form that applies with Apply. The header never reflows.
 */
export function TimeRangePicker({ value, onChange }: { value: TimeRange; onChange: (r: TimeRange) => void }) {
  const [draft, setDraft] = useState<Draft>(() => draftFor(value));
  const [customOpen, setCustomOpen] = useState(false);
  // Each opening starts the custom fields from the window currently showing,
  // and shows them only when that window is custom.
  const { open, close, rootRef, panelId, triggerProps } = usePopover(() => {
    setDraft(draftFor(value));
    setCustomOpen(value.key === 'custom');
  });
  const customId = `${panelId}-custom`;
  const isCustom = value.key === 'custom';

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

  const label = value.key === 'custom' ? customLabel(value.from, value.to) : TIME_RANGE_LABELS[value.key];

  return (
    <div className="time-range-pop" ref={rootRef}>
      <button
        type="button"
        className="btn btn--outline"
        aria-haspopup="dialog"
        aria-label={`Time range: ${label}`}
        {...triggerProps}
      >
        <Calendar />
        <span className="time-range-pop__value">{label}</span>
        <span className="btn__chevron"><ChevronDown /></span>
      </button>

      {open && (
        <div id={panelId} role="dialog" aria-label="Choose a time range" className="popover time-range-pop__panel">
          <div className="time-range-pop__presets" role="group" aria-label="Time Range">
            {PRESET_KEYS.map((k) => {
              const on = value.key === k;
              return (
                <button
                  key={k}
                  type="button"
                  className={on ? 'menu-item menu-item--on' : 'menu-item'}
                  aria-pressed={on}
                  autoFocus={on}
                  onClick={() => pickPreset(k)}
                >
                  {TIME_RANGE_LABELS[k]}
                  {on && <Check />}
                </button>
              );
            })}
            <div className="time-range-pop__sep" role="separator" />
            <button
              type="button"
              className={isCustom ? 'menu-item menu-item--on' : 'menu-item'}
              aria-pressed={isCustom}
              aria-expanded={customOpen}
              aria-controls={customOpen ? customId : undefined}
              onClick={() => setCustomOpen(true)}
            >
              {TIME_RANGE_LABELS.custom}
              {isCustom && <Check />}
            </button>
          </div>

          {customOpen && (
            <form
              id={customId}
              aria-label="Custom Time Range"
              className="time-range-pop__custom"
              onSubmit={(e) => {
                e.preventDefault();
                apply();
              }}
            >
              <label className="time-range-pop__field">
                <span className="small muted-dark">From</span>
                <input
                  type="datetime-local"
                  step={1}
                  value={draft.from}
                  autoFocus
                  onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))}
                />
              </label>
              <label className="time-range-pop__field">
                <span className="small muted-dark">To</span>
                <input
                  type="datetime-local"
                  step={1}
                  value={draft.to}
                  max={toLocalInput(new Date())}
                  onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))}
                />
              </label>
              <div className="muted xsmall">Times in {localZoneLabel(from ?? new Date())}.</div>
              {error && draft.from && draft.to && <div role="alert" className="time-range-pop__error small">{error}</div>}
              <div className="time-range-pop__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => close()}>Cancel</button>
                <button type="submit" className="btn btn--primary btn--sm" disabled={!!error}>Apply</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
