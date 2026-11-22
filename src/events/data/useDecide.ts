import { useMutation, useQueryClient } from '@tanstack/react-query';
import { source } from './source';
import type { DecideResult } from './dataSource';

export { DecideError } from './dataSource';

/**
 * The only write the dashboard makes (DASHBOARD.md §9). The source guards it with
 * queue_state = 'pending', so a row someone already decided comes back as 'already-decided'.
 */
export function useDecide(userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }): Promise<DecideResult> =>
      source.decide(id, approve, userId),
    onSettled: () => qc.invalidateQueries({ queryKey: ['scan_events'] }),
  });
}
