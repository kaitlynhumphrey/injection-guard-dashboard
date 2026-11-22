import { NavLink } from 'react-router';
import { useTimeRangeSearch } from '../shared/useSearchState';
import { ShieldCheck } from '../shared/ui/Icons';
import { AccountMenu } from './AccountMenu';

interface Props {
  live: boolean;
  error: boolean;
  agent: string | null;
  email: string | null;
  pending: number;
}

export function Header({ live, error, agent, email, pending }: Props) {
  const status = !live
    ? { color: 'var(--conn-demo)', text: 'Demo data (no Supabase keys)' }
    : error
      ? { color: 'var(--conn-error)', text: 'Supabase error' }
      : { color: 'var(--conn-ok)', text: 'Connected' };

  // Carry the time window (e.g. ?range=7d) across tabs.
  const search = useTimeRangeSearch();
  const nav = [
    { label: 'Overview', to: '/', end: true, count: 0 },
    { label: 'Review Queue', to: '/review', end: false, count: pending },
    { label: 'Events', to: '/events', end: false, count: 0 },
  ];

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <div className="brand">
          <div className="brand__mark">
            <ShieldCheck />
          </div>
          <div className="brand__name">Injection Guard</div>
        </div>
        <nav aria-label="Main" className="nav">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={{ pathname: n.to, search }}
              end={n.end}
              className={({ isActive }) => (isActive ? 'nav__link nav__link--active' : 'nav__link')}
            >
              {n.label}
              {n.count > 0 && (
                <span className="count">
                  {n.count}
                  <span className="sr-only"> waiting</span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="topbar__meta">
          <span className="conn">
            <span className="dot" style={{ background: status.color }} />
            {status.text}
          </span>
          {agent && (
            <span className="topbar__agent">
              Agent <span className="mono">{agent}</span>
            </span>
          )}
          <span className="topbar__sep" aria-hidden />
          <AccountMenu email={email} />
        </div>
      </div>
    </header>
  );
}
