import { useQuery } from '@tanstack/react-query';
import { source } from './source';
import type { ReviewerEmails } from './dataSource';

export type { ReviewerEmails } from './dataSource';

/**
 * Reviewer id → email, to show who decided an event (`reviewed_by`). Needs the "reviewers can
 * read reviewers" policy (supabase/reviewers-read-policy.sql). Without it Supabase returns only
 * the signed-in reviewer's own row, and everyone else falls back to a short id.
 */
export function useReviewerEmails(): ReviewerEmails | undefined {
  return useQuery({
    queryKey: ['reviewers'],
    staleTime: 5 * 60_000,
    queryFn: () => source.reviewers(),
  }).data;
}

/** The reviewer's email, or a short form of their id when it isn't known. */
export function reviewerLabel(id: string, emails: ReviewerEmails | undefined): string {
  return emails?.get(id) ?? `reviewer ${id.slice(0, 8)}`;
}
