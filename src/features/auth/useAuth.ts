import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { REVIEWERS, supabase, throwIfError } from '../../events/data/supabase';

export type AuthState =
  | { kind: 'demo' }
  | { kind: 'loading' }
  | { kind: 'signed-out' }
  | { kind: 'not-reviewer'; session: Session }
  | { kind: 'reviewer-error'; session: Session; message: string }
  | { kind: 'reviewer'; session: Session };

/** Supabase Auth session plus the public.reviewers membership check (DASHBOARD.md §3). */
export function useAuth(): AuthState {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const reviewer = useQuery({
    queryKey: ['reviewer', userId],
    enabled: !!supabase && !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase!
        .from(REVIEWERS)
        .select('user_id')
        .eq('user_id', userId!)
        .maybeSingle();
      throwIfError(error);
      return data !== null;
    },
  });

  if (!supabase) return { kind: 'demo' };
  if (session === undefined) return { kind: 'loading' };
  if (!session) return { kind: 'signed-out' };
  if (reviewer.isPending) return { kind: 'loading' };
  if (reviewer.isError) return { kind: 'reviewer-error', session, message: reviewer.error.message };
  return reviewer.data ? { kind: 'reviewer', session } : { kind: 'not-reviewer', session };
}

export async function signOut() {
  await supabase?.auth.signOut();
}
