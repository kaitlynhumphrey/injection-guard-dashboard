import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { useNavigateKeepingSearch } from '../hooks/useSearchState';
import { eventPath } from '../lib/paths';
import { fetchAllEvents, useScanEvents } from '../hooks/useScanEvents';
import { useRange } from '../hooks/useRange';
import { isMultiDay, summarize } from '../lib/summary';
import { filterEvents, type EventFilters } from '../lib/filters';
import { downloadCsv } from '../lib/format';
import { rangeSlug } from '../lib/range';
import { scrollToDetailOnMobile } from '../lib/scroll';
import { useLayout, useViewer } from '../layout/context';
import { PageHead } from '../components/PageHead';
import { RangeSelect } from '../components/RangePicker';
import { EventsTable } from '../components/EventsTable';
import { EventDetail } from '../components/EventDetail';
import { RowLimitNotice } from '../components/RowLimitNotice';
import { EventsError } from './EventsError';

export function EventsPage() {
  const [range, setRange] = useRange();
  const { eventId } = useParams();
  const navigate = useNavigateKeepingSearch();
  const { userId } = useViewer();
  const { onNotice } = useLayout();
  const [query, setQuery] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const [exporting, setExporting] = useState(false);

  const { data, isLoading, isError, error } = useScanEvents(range, true);
  const events = useMemo(() => data?.events ?? [], [data]);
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
      downloadCsv(rows, `injection-guard_${rangeSlug(range)}.csv`);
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
    scrollToDetailOnMobile();
  };

  return (
    <>
      <PageHead
        title="Events"
        subtitle="Every scan decision in the selected range, newest first"
        actions={
          <>
            <RangeSelect value={range} onChange={setRange} />
            <button
              type="button"
              className="btn btn--primary"
              disabled={exporting || !data || data.total === 0}
              onClick={exportCsv}
            >
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
          </>
        }
      />

      {isError && <EventsError error={error} />}
      {data && <RowLimitNotice shown={data.events.length} total={data.total} exportHint />}

      {isLoading ? (
        <div className="card empty">Loading scan events…</div>
      ) : (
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
      )}
    </>
  );
}
