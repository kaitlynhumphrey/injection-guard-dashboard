import type { ScanEvent } from '../types';

/** Reviewer id → email (public.reviewers), for showing who decided an event. */
export type ReviewerEmails = ReadonlyMap<string, string>;

/** Result of the guarded decision write: 'already-decided' when the row was no longer pending. */
export type DecideResult = 'ok' | 'already-decided';

/** A decision failure with a message meant for the reviewer. */
export class DecideError extends Error {}

/**
 * Everything the dashboard reads or writes, behind one interface so the hooks never branch on
 * demo mode. `supabaseSource` talks to public.scan_events; `demoSource` uses the seeded
 * in-memory rows. `source.ts` picks one at start-up.
 *
 * Windows are [from, toExclusive), with toExclusive null meaning "up to now", and both
 * `window` and `page` use the same definition so the view and the CSV export always agree.
 */
export interface DataSource {
  /** The newest `limit` rows in the window, returned oldest first, plus the window's exact total. */
  window(from: Date, toExclusive: Date | null, limit: number): Promise<{ events: ScanEvent[]; total: number }>;
  /**
   * One page of the window, oldest first (ties broken by id so pages are stable). With
   * `withTotal`, also the window's exact row count; otherwise `total` is null.
   */
  page(
    from: Date,
    toExclusive: Date | null,
    offset: number,
    size: number,
    withTotal: boolean,
  ): Promise<{ events: ScanEvent[]; total: number | null }>;
  /** Every row waiting for review (queue_state 'pending'), oldest first, whatever the window. */
  queue(): Promise<ScanEvent[]>;
  /** The one write (DASHBOARD.md §9), guarded so only a still-pending row changes. */
  decide(id: string, approve: boolean, userId: string | null): Promise<DecideResult>;
  /** Emails of the reviewers this user may see (all of them with the read policy, else just their own). */
  reviewers(): Promise<ReviewerEmails>;
}
