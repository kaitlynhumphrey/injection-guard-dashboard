import { useQuery } from '@tanstack/react-query';
import { DEMO_REVIEWERS } from './demoData';
import { REVIEWERS, supabase, throwIfError } from './supabase';

export type ReviewerEmails = ReadonlyMap<string, string>;

/**
 * Reviewer id → email, to show who decided an event (`reviewed_by`). Needs the "reviewers can
 * read reviewers" policy (supabase/reviewers-read-policy.sql). Without it Supabase returns only
 * the signed-in reviewer's own row, and everyone else falls back to a short id.
 */
export function useReviewerEmails(): ReviewerEmails | undefined {
  return useQuery({
    queryKey: ['reviewers'],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<ReviewerEmails> => {
      if (!supabase) return new Map(Object.entries(DEMO_REVIEWERS));
      const { data, error } = await supabase.from(REVIEWERS).select('user_id, email');
      throwIfError(error);
      const rows = (data ?? []) as { user_id: string; email: string | null }[];
      return new Map(rows.filter((r) => r.email).map((r) => [r.user_id, r.email!]));
    },
  }).data;
}

/** The reviewer's email, or a short form of their id when it isn't known. */
export function reviewerLabel(id: string, emails: ReviewerEmails | undefined): string {
  return emails?.get(id) ?? `reviewer ${id.slice(0, 8)}`;
}
