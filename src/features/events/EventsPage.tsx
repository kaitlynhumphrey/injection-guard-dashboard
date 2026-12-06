import { useMemo } from 'react';
import { useParams } from 'react-router';
import { useNavigateKeepingSearch, useSearchParam } from '../../shared/useSearchState';
import { eventPath } from '../../shared/paths';
import { useWindowEvents } from '../../events/data/useScanEvents';
import { useTimeRange } from '../../timeRange/useTimeRange';
import { isMultiDay, peakEvent } from '../../events/summary';
import { filterEvents, type EventFilters } from './filters';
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
  // In the URL so the Overview can link to a filtered table (?q=<source>&flagged=1).
  const [queryParam, setQueryParam] = useSearchParam('q');
  const [flaggedParam, setFlaggedParam] = useSearchParam('flagged');
  const query = queryParam ?? '';
  const flaggedOnly = flaggedParam === '1';
  const setQuery = (q: string) => setQueryParam(q || null);
  const setFlaggedOnly = (on: boolean) => setFlaggedParam(on ? '1' : null);

  const windowEvents = useWindowEvents(range);
  const { events, total } = windowEvents;
  const multiDay = useMemo(() => isMultiDay(events), [events]);

  const filters = useMemo<EventFilters>(() => ({ q: query, flaggedOnly }), [query, flaggedOnly]);
  // Newest first.
  const filtered = useMemo(() => filterEvents(events, filters).reverse(), [events, filters]);

  const { exporting, exportCsv } = useCsvExport(range, filters);

  const selected = events.find((e) => e.id === eventId) ?? peakEvent(events) ?? events[events.length - 1] ?? null;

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
            <EventDetail event={selected} multiDay={multiDay} />
          </div>
        </section>
      </WindowEventsState>
    </>
  );
}
