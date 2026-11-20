import { useMutation, useQueryClient } from '@tanstack/react-query';
import { demoDecide } from '../lib/demoData';
import { SCAN_EVENTS, supabase } from '../lib/supabase';

export type DecideResult = 'ok' | 'already-decided';

/** A decision failure with a message meant for the reviewer. */
export class DecideError extends Error {}

/**
 * The only write the dashboard makes (DASHBOARD.md §9). Guarded by queue_state = 'pending'
 * so two reviewers can't both decide the same row.
 */
export function useDecide(userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }): Promise<DecideResult> => {
      if (!supabase) return demoDecide(id, approve) ? 'ok' : 'already-decided';
      if (!userId) throw new DecideError('You are signed out. Sign in again.');
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from(SCAN_EVENTS)
        .update({
          queue_state: approve ? 'approved' : 'denied',
          resolution: approve ? 'allow-once' : 'deny',
          resolved_at: now,
          reviewed_by: userId,
          reviewed_at: now,
        })
        .eq('id', id)
        .eq('queue_state', 'pending')
        .select('id');
      if (error) {
        throw new DecideError(
          /row-level security|permission/i.test(error.message)
            ? 'Supabase refused the change. Check that your account is still a reviewer.'
            : error.message,
        );
      }
      return data.length === 0 ? 'already-decided' : 'ok';
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['scan_events'] }),
  });
}
