import { useState, type KeyboardEvent } from 'react';

/**
 * Keyboard navigation for a widget that takes focus as one element (like a chart):
 * arrow keys / Home / End move between `count` items, Enter or Space activates one.
 * `initial` picks the item to start on when focus arrives (default: the last one).
 */
export function useRovingIndex(count: number, onActivate: (i: number) => void, initial?: () => number | null) {
  const [raw, setActive] = useState<number | null>(null);
  const active = raw !== null && raw < count ? raw : null; // data can shrink between polls

  const onKeyDown = (e: KeyboardEvent) => {
    if (count === 0) return;
    const cur = active ?? count - 1;
    const moves: Record<string, number> = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: count - 1 };
    if (e.key in moves) {
      e.preventDefault();
      setActive(Math.min(count - 1, Math.max(0, moves[e.key])));
    } else if ((e.key === 'Enter' || e.key === ' ') && active !== null) {
      e.preventDefault();
      onActivate(active);
    }
  };

  const keyProps = {
    onKeyDown,
    onFocus: () => setActive((a) => a ?? initial?.() ?? (count ? count - 1 : null)),
    onBlur: () => setActive(null),
  };
  return { active, setActive, keyProps };
}
