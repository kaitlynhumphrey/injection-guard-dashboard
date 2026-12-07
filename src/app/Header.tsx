import { NavLink } from 'react-router';
import { useTimeRangeSearch } from '../shared/useSearchState';
import { ShieldCheck } from '../shared/ui/Icons';
import { AccountMenu } from './AccountMenu';

interface Props {
  email: string | null;
  pending: number;
}

export function Header({ email, pending }: Props) {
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
          <AccountMenu email={email} />
        </div>
      </div>
    </header>
  );
}
