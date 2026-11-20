import { Warning } from '../shared/ui/Icons';

/** Warns when the window has more events than were loaded, so nothing is missing silently. */
export function RowLimitNotice({ shown, total, exportHint }: { shown: number; total: number; exportHint?: boolean }) {
  if (shown >= total) return null;
  return (
    <div role="status" className="banner">
      <span className="banner__icon">
        <Warning />
      </span>
      <div className="banner__text">
        <strong>
          Showing the latest {shown.toLocaleString()} of {total.toLocaleString()} events in this window.
        </strong>{' '}
        Everything on this page only covers those. Narrow the range to see them all
        {exportHint ? ', or use Export CSV, which always includes every event.' : '.'}
      </div>
    </div>
  );
}
