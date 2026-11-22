import type { KeyboardEvent } from 'react';
import { usePopover } from '../shared/ui/usePopover';
import { THEME_LABELS, useTheme, type ThemePref } from '../shared/theme';
import { signOut } from '../features/auth/useAuth';
import { Check, LogOut, Monitor, Moon, Sun, User } from '../shared/ui/Icons';

const THEME_ICONS = { light: Sun, dark: Moon, system: Monitor };
const THEMES: ThemePref[] = ['light', 'dark', 'system'];

/** Arrow keys, Home and End move focus between the menu's items. */
function moveFocus(e: KeyboardEvent<HTMLDivElement>) {
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
  const i = items.indexOf(document.activeElement as HTMLElement);
  const next =
    e.key === 'ArrowDown' ? (i + 1) % items.length
    : e.key === 'ArrowUp' ? (i - 1 + items.length) % items.length
    : e.key === 'Home' ? 0
    : e.key === 'End' ? items.length - 1
    : null;
  if (next === null) return;
  e.preventDefault();
  items[next]?.focus();
}

/** Avatar button with the reviewer's email, the theme choice and Sign out (no email in demo mode). */
export function AccountMenu({ email }: { email: string | null }) {
  const [theme, setTheme] = useTheme();
  const { open, close, rootRef, panelId, triggerProps } = usePopover();
  const initial = email?.trim()[0]?.toUpperCase();

  return (
    <div className="account" ref={rootRef}>
      <button
        type="button"
        className="avatar"
        aria-haspopup="menu"
        aria-label={email ? `Account and theme (${email})` : 'Theme'}
        title={email ?? undefined}
        {...triggerProps}
      >
        {initial ?? <User />}
      </button>

      {open && (
        <div id={panelId} role="menu" aria-label="Account" className="popover menu account__menu" onKeyDown={moveFocus}>
          <div className="menu__label menu__label--strong ellipsis">{email ?? 'Demo data'}</div>
          <div className="menu__sep" role="separator" />
          <div className="menu__label" id={`${panelId}-theme`}>Theme</div>
          <div role="group" aria-labelledby={`${panelId}-theme`} className="menu__group">
            {THEMES.map((t) => {
              const Icon = THEME_ICONS[t];
              const on = t === theme;
              return (
                <button
                  key={t}
                  type="button"
                  role="menuitemradio"
                  aria-checked={on}
                  autoFocus={on}
                  className={on ? 'menu-item menu-item--on' : 'menu-item'}
                  onClick={() => setTheme(t)}
                >
                  <span className="menu-item__lead"><Icon />{THEME_LABELS[t]}</span>
                  {on && <Check />}
                </button>
              );
            })}
          </div>
          {email && (
            <>
              <div className="menu__sep" role="separator" />
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  close(false);
                  void signOut();
                }}
              >
                <span className="menu-item__lead"><LogOut />Sign out</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
