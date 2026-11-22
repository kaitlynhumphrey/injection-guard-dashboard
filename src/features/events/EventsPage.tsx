import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { useNavigateKeepingSearch } from '../../shared/useSearchState';
import { eventPath } from '../../shared/paths';
import { useWindowEvents } from '../../events/data/useScanEvents';
import { fetchAllEvents } from './exportEvents';
import { useTimeRange } from '../../timeRange/useTimeRange';
import { isMultiDay, summarize } from '../../events/summary';
import { filterEvents, type EventFilters } from './filters';
import { downloadCsv } from '../../events/format';
import { useReviewerEmails } from '../../events/data/useReviewers';
import { timeRangeSlug } from '../../timeRange/timeRange';
import { revealElement } from '../../shared/scroll';
import { useLayout, useViewer } from '../../app/context';
import { PageHead } from '../../shared/ui/PageHead';
import { TimeRangePicker } from '../../timeRange/TimeRangePicker';
import { Download } from '../../shared/ui/Icons';
import { EventsTable } from './EventsTable';
import { EventDetail } from '../../events/EventDetail';
import { WindowEventsState } from '../../events/WindowEventsState';

export function EventsPage() {
  const [range, setRange] = useTimeRange();
  const { eventId } = useParams();
  const navigate = useNavigateKeepingSearch();
  const { userId } = useViewer();
  const { onNotice } = useLayout();
  const reviewers = useReviewerEmails();
  const [query, setQuery] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const [exporting, setExporting] = useState(false);

  const windowEvents = useWindowEvents(range);
  const { events, total } = windowEvents;
  const summary = useMemo(() => summarize(events), [events]);
  const multiDay = useMemo(() => isMultiDay(events), [events]);

  const filters: EventFilters = { q: query, flaggedOnly };
  // Newest first.
  const filtered = useMemo(() => filterEvents(events, { q: query, flaggedOnly }).reverse(), [events, query, flaggedOnly]);

  // Fetches every row in the window (not just the loaded ones), then applies the table filters.
  const exportCsv = async () => {
    setExporting(true);
    try {
      const { events: all, expected } = await fetchAllEvents(range);
      const rows = filterEvents(all, filters).reverse();
      downloadCsv(rows, `injection-guard_${timeRangeSlug(range)}.csv`, reviewers);
      if (all.length < expected) {
        onNotice({
          tone: 'warn',
          text: `Export may be incomplete: received ${all.length.toLocaleString()} of ${expected.toLocaleString()} events. Try again or narrow the range.`,
        });
      } else {
        const filteredNote = rows.length < all.length ? ` (filtered from ${all.length.toLocaleString()})` : '';
        onNotice({ tone: 'ok', text: `Exported ${rows.length.toLocaleString()} events${filteredNote}.` });
      }
    } catch (err) {
      onNotice({ tone: 'error', text: `Export failed: ${(err as Error).message}` });
    } finally {
      setExporting(false);
    }
  };

  const selected = events.find((e) => e.id === eventId) ?? summary.peak ?? events[events.length - 1] ?? null;

  const select = (id: string) => {
    navigate(eventPath('events', id));
    revealElement('detail', { mobileOnly: true, block: 'start' });
  };

  return (
    <>
      <PageHead
        title="Events"
        subtitle="Every scan decision in the selected range, newest first"
        actions={
          <>
            <TimeRangePicker value={range} onChange={setRange} />
            <button
              type="button"
              className="btn btn--outline"
              disabled={exporting || total === 0}
              onClick={exportCsv}
            >
              <Download />
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
          </>
        }
      />

      <WindowEventsState state={windowEvents} exportHint>
        <section className="row row--top">
          <div className="row__main">
            <EventsTable
              events={filtered}
              query={query}
              onQuery={setQuery}
              flaggedOnly={flaggedOnly}
              onFlaggedOnly={setFlaggedOnly}
              selectedId={selected?.id ?? null}
              onSelect={select}
              multiDay={multiDay}
            />
          </div>
          <div className="row__side row__side--wide" id="detail">
            <EventDetail event={selected} multiDay={multiDay} userId={userId} onNotice={onNotice} />
          </div>
        </section>
      </WindowEventsState>
    </>
  );
}
