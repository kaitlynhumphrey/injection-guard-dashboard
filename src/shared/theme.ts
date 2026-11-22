import { useSyncExternalStore } from 'react';

/**
 * Light / dark theme. The reviewer's choice is kept in localStorage (per browser). "system"
 * follows the OS setting. The resolved theme is always written to <html data-theme> as
 * "light" or "dark", so tokens.css needs only one dark block. index.html runs the same
 * resolution inline before first paint to avoid a flash of the wrong theme; keep the two in sync.
 */
export type ThemePref = 'light' | 'dark' | 'system';

export const THEME_LABELS: Record<ThemePref, string> = { light: 'Light', dark: 'Dark', system: 'System' };

const KEY = 'ig-theme';
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {
    // Storage blocked (private window, site data off): fall back to the OS setting.
  }
  return 'system';
}

let pref = readPref();

function apply() {
  const dark = pref === 'dark' || (pref === 'system' && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

function update(next: ThemePref) {
  pref = next;
  apply();
  listeners.forEach((l) => l());
}

export function setTheme(next: ThemePref) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Not saved; the choice still applies until the page reloads.
  }
  update(next);
}

darkQuery.addEventListener('change', apply);
// Another tab changed the theme.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) update(readPref());
});
apply();

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useTheme(): [ThemePref, (t: ThemePref) => void] {
  return [useSyncExternalStore(subscribe, () => pref), setTheme];
}
