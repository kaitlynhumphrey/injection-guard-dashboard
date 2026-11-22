import { NavLink } from 'react-router';
import { useTimeRangeSearch } from '../shared/useSearchState';
import { signOut } from '../features/auth/useAuth';
import { ShieldCheck } from '../shared/ui/Icons';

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
    { label: 'Overview', to: '/', end: true },
    { label: pending ? `Review queue (${pending})` : 'Review queue', to: '/review', end: false },
    { label: 'Events', to: '/events', end: false },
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
            </NavLink>
          ))}
        </nav>
        <div className="topbar__meta">
          <div className="chip chip--outline">
            <span className="dot" style={{ background: status.color }} />
            {status.text}
          </div>
          {agent && (
            <div className="chip">
              Agent: <strong>{agent}</strong>
            </div>
          )}
          {email && (
            <div className="chip">
              <span className="ellipsis" style={{ maxWidth: 180 }}>{email}</span>
              <button type="button" className="link-btn" onClick={signOut}>Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
