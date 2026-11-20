import { Link } from 'react-router';
import { fmtEventTime } from '../../lib/format';
import type { Bucket } from '../../lib/timeScale';
import { TierPill } from '../TierPill';
import { fmtBucket } from './bucketFormat';

const MAX_ROWS = 20;

interface Props {
  bucket: Bucket;
  multiDay: boolean;
  onSelectEvent: (id: string) => void;
  onClose: () => void;
  /** Events tab, narrowed to exactly this bucket. */
  eventsLink: { pathname: string; search: string };
}

/** The events in one column of the counts chart, riskiest first. */
export function BucketList({ bucket, multiDay, onSelectEvent, onClose, eventsLink }: Props) {
  const rows = [...bucket.events].sort((a, b) => b.score - a.score || b.at.getTime() - a.at.getTime());
  const shown = rows.slice(0, MAX_ROWS);
  return (
    <section aria-label="Events in the selected period" className="bucket-list">
      <div className="chart-detail__head">
        <div className="stack stack--tight">
          <div className="strong">{fmtBucket(bucket, multiDay)}</div>
          <div className="muted small">
            {bucket.total.toLocaleString()} event{bucket.total === 1 ? '' : 's'}
            {rows.length > MAX_ROWS && <> · showing the {MAX_ROWS} highest-risk</>}
          </div>
        </div>
        <div className="chart-detail__actions">
          <Link to={eventsLink} className="small">View all in Events</Link>
          <button type="button" className="notice__close" aria-label="Close event list" onClick={onClose}>×</button>
        </div>
      </div>
      <ul className="bucket-list__rows">
        {shown.map((e) => (
          <li key={e.id}>
            <button type="button" className="bucket-list__row" onClick={() => onSelectEvent(e.id)}>
              <span className="bucket-list__score mono">{e.score}</span>
              <span className="mono ellipsis bucket-list__source">{e.sourceLabel}</span>
              <span className="mono muted-dark bucket-list__tool">{e.tool}</span>
              <span className="mono muted-dark">{fmtEventTime(e.at, multiDay)}</span>
              <TierPill score={e.score} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
