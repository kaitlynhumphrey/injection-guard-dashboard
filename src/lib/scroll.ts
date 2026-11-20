/**
 * After the next paint, scroll an element into view. `nearest` only scrolls as far as needed.
 * With `mobileOnly`, only on narrow screens, where panels stack below the list instead of beside it.
 */
export function revealElement(id: string, { mobileOnly = false, block = 'nearest' as ScrollLogicalPosition } = {}) {
  if (mobileOnly && !window.matchMedia('(max-width: 900px)').matches) return;
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block }));
}
