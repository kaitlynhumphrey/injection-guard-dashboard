import { useMemo } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { useAuth } from '../features/auth/useAuth';
import { NotReviewer, SignIn } from '../features/auth/SignIn';
import { DashboardLayout } from './DashboardLayout';
import { ViewerContext, type Viewer } from '../shared/viewer';
import { OverviewPage } from '../features/overview/OverviewPage';
import { EventsPage } from '../features/events/EventsPage';
import { ReviewPage } from '../features/review/ReviewPage';

// Browser (not hash) routing: Supabase magic links return the session in the URL hash.
const router = createBrowserRouter([
  {
    path: '/',
    element: <DashboardLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: 'events/:eventId?', element: <EventsPage /> },
      { path: 'review/:eventId?', element: <ReviewPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

export default function App() {
  const auth = useAuth();
  const session = auth.kind === 'reviewer' ? auth.session : null;
  const viewer = useMemo<Viewer>(
    () => ({ userId: session?.user.id ?? null, email: session?.user.email ?? null }),
    [session],
  );

  if (auth.kind === 'loading') return <div className="auth"><div className="muted-2">Loading…</div></div>;
  if (auth.kind === 'signed-out') return <SignIn />;
  if (auth.kind === 'not-reviewer') return <NotReviewer email={auth.session.user.email} />;
  if (auth.kind === 'reviewer-error') return <NotReviewer email={auth.session.user.email} error={auth.message} />;

  return (
    <ViewerContext.Provider value={viewer}>
      <RouterProvider router={router} />
    </ViewerContext.Provider>
  );
}
