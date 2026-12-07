import { useCallback, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useNavigateKeepingSearch, useSetSearch } from '../../shared/useSearchState';
import { eventPath } from '../../shared/paths';
import { useWindowEvents } from '../../events/data/useScanEvents';
import { useTimeRange } from '../../timeRange/useTimeRange';
import { isMultiDay } from '../../events/summary';
import { filterEvents, filtersFromParams, filtersToParams, type EventFilters } from './filters';
import { reviewerLabel, useReviewerEmails } from '../../events/data/useReviewers';
import { useCsvExport } from './useCsvExport';
import { revealElement } from '../../shared/scroll';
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
  // Search and filters live in the URL, so links can open a filtered table (the Overview
  // links with ?q=<source>&flagged=1) and a shared link shows the same rows.
  const [params] = useSearchParams();
  const setSearch = useSetSearch();
  const search = params.toString();
  const filters = useMemo(() => filtersFromParams(new URLSearchParams(search)), [search]);
  const setFilters = (f: EventFilters) => setSearch(filtersToParams(f));

  const reviewers = useReviewerEmails();
  const reviewerName = useCallback((id: string) => reviewerLabel(id, reviewers), [reviewers]);

  const windowEvents = useWindowEvents(range);
  const { events, total } = windowEvents;
  const multiDay = useMemo(() => isMultiDay(events), [events]);

  // Newest first.
  const filtered = useMemo(() => filterEvents(events, filters, reviewerName).reverse(), [events, filters, reviewerName]);

  const { exporting, exportCsv } = useCsvExport(range, filters);

  // Only ever show a row the table is showing: the chosen one if it survives the
  // filters, otherwise the top (newest) visible row.
  const selected = filtered.find((e) => e.id === eventId) ?? filtered[0] ?? null;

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

      <WindowEventsState state={windowEvents}>
        <section className="row row--top">
          <div className="row__main">
            <EventsTable
              events={filtered}
              windowEvents={events}
              windowTotal={total}
              filters={filters}
              onFilters={setFilters}
              reviewerName={reviewerName}
              selectedId={selected?.id ?? null}
              onSelect={select}
              multiDay={multiDay}
            />
          </div>
          <div className="row__side row__side--wide row__side--sticky" id="detail">
            <EventDetail event={selected} multiDay={multiDay} />
          </div>
        </section>
      </WindowEventsState>
    </>
  );
}
