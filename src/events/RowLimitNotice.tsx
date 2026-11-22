import { Banner } from '../shared/ui/Banner';

/** Warns when the window has more events than were loaded, so nothing is missing silently. */
export function RowLimitNotice({
  shown,
  total,
  exportHint,
}: {
  shown: number;
  total: number;
  exportHint?: boolean;
}) {
  if (shown >= total) return null;
  return (
    <Banner icon>
      <strong>
        Showing the latest {shown.toLocaleString()} of {total.toLocaleString()} events in this
        window.
      </strong>{' '}
      Everything on this page only covers those. Narrow the range to see them all
      {exportHint ? ', or use Export CSV, which always includes every event.' : '.'}
    </Banner>
  );
}
