import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useReviewQueue, useScanEvents } from '../hooks/useScanEvents';
import { useRange } from '../hooks/useRange';
import { isMultiDay, summarize } from '../lib/summary';
import { isLive } from '../lib/range';
import { PageHead } from '../components/PageHead';
import { RangeSelect } from '../components/RangePicker';
import { JudgeBanner } from '../components/JudgeBanner';
import { KpiTiles } from '../components/KpiTiles';
import { RiskChart } from '../components/RiskChart';
import { SignalsCard, TiersCard } from '../components/SideCards';
import { ChartEventPanel } from '../components/ChartEventPanel';
import { useLayout, useViewer } from '../layout/context';
import { RowLimitNotice } from '../components/RowLimitNotice';
import { EventsError } from './EventsError';

export function OverviewPage() {
  const [range, setRange] = useRange();
  const [params, setParams] = useSearchParams();
  const { userId } = useViewer();
  const { onNotice } = useLayout();
  const { data, isLoading, isError, error } = useScanEvents(range, true);
  const events = useMemo(() => data?.events ?? [], [data]);
  const queue = useReviewQueue(true).data ?? [];

  const summary = useMemo(() => summarize(events), [events]);
  const multiDay = useMemo(() => isMultiDay(events), [events]);

  // The picked bar lives in ?event= next to ?range=. It closes if the event leaves the range.
  const selected = events.find((e) => e.id === params.get('event')) ?? null;

  const setSelected = (id: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id) next.set('event', id);
        else next.delete('event');
        return next;
      },
      { replace: true },
    );

  const toggle = (id: string) => {
    const opening = id !== selected?.id;
    setSelected(opening ? id : null);
    // On small screens the panel can land below the fold.
    if (opening) {
      requestAnimationFrame(() =>
        document.getElementById('chart-detail')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }),
      );
    }
  };

  const eventsSearch = (() => {
    const p = new URLSearchParams(params);
    p.delete('event');
    const s = p.toString();
    return s ? `?${s}` : '';
  })();

  return (
    <>
      <PageHead
        title="Overview"
        subtitle={
          <>
            Prompt-injection scans from OpenClaw tool calls ·{' '}
            {isLive(range) ? 'refreshes every 15 s' : 'past window, not refreshing'}
          </>
        }
        actions={<RangeSelect value={range} onChange={setRange} />}
      />

      {isError && <EventsError error={error} />}
      {data && <RowLimitNotice shown={data.events.length} total={data.total} />}

      {isLoading ? (
        <div className="card empty">Loading scan events…</div>
      ) : (
        <>
          <JudgeBanner errors={summary.judgeErrors} judgedReads={summary.judgedReads} detail={summary.latestJudgeError} />
          <KpiTiles s={summary} queue={queue} />
          <section className="row row--top">
            <div className="row__main">
              <RiskChart
                events={events}
                selectedId={selected?.id ?? null}
                onSelect={toggle}
                multiDay={multiDay}
                footer={
                  !selected ? (
                    events.length > 0 && <p className="muted small chart__hint">Select an event to view details.</p>
                  ) : (
                    <ChartEventPanel
                      event={selected}
                      multiDay={multiDay}
                      userId={userId}
                      onNotice={onNotice}
                      onClose={() => setSelected(null)}
                      eventsLink={{ pathname: `/events/${encodeURIComponent(selected.id)}`, search: eventsSearch }}
                    />
                  )
                }
              />
            </div>
            <div className="row__side">
              <SignalsCard s={summary} />
              <TiersCard s={summary} />
            </div>
          </section>
        </>
      )}
    </>
  );
}
