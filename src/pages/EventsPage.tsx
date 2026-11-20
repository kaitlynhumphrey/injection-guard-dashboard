import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useScanEvents } from '../hooks/useScanEvents';
import { useRange } from '../hooks/useRange';
import { isMultiDay, summarize } from '../lib/summary';
import { topRule } from '../lib/tiers';
import { downloadCsv } from '../lib/format';
import { rangeSlug } from '../lib/range';
import { scrollToDetailOnMobile } from '../lib/scroll';
import { useLayout, useViewer } from '../layout/context';
import { PageHead } from '../components/PageHead';
import { RangeSelect } from '../components/RangePicker';
import { EventsTable } from '../components/EventsTable';
import { EventDetail } from '../components/EventDetail';
import { EventsError } from './EventsError';

export function EventsPage() {
  const [range, setRange] = useRange();
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { userId } = useViewer();
  const { onNotice } = useLayout();
  const [query, setQuery] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);

  const { data: events = [], isLoading, isError, error } = useScanEvents(range, true);
  const summary = useMemo(() => summarize(events), [events]);
  const multiDay = useMemo(() => isMultiDay(events), [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = events.filter((e) => {
      if (flaggedOnly && e.score === 0) return false;
      if (!q) return true;
      return (
        e.sourceLabel.toLowerCase().includes(q) ||
        (e.sourceUrl ?? '').toLowerCase().includes(q) ||
        e.tool.toLowerCase().includes(q) ||
        topRule(e).toLowerCase().includes(q) ||
        e.signals.some((s) => s.id.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))
      );
    });
    return [...list].reverse(); // newest first
  }, [events, query, flaggedOnly]);

  const selected = events.find((e) => e.id === eventId) ?? summary.peak ?? events[events.length - 1] ?? null;

  const select = (id: string) => {
    navigate({ pathname: `/events/${encodeURIComponent(id)}`, search: window.location.search }, { replace: true });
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
              disabled={filtered.length === 0}
              onClick={() => downloadCsv(filtered, `injection-guard_${rangeSlug(range)}.csv`)}
            >
              Export CSV
            </button>
          </>
        }
      />

      {isError && <EventsError error={error} />}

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
