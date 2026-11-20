import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useReviewQueue, useScanEvents } from '../hooks/useScanEvents';
import { useRange } from '../hooks/useRange';
import { isMultiDay, summarize } from '../lib/summary';
import { isLive, toUtcParam, windowOf } from '../lib/range';
import { bucketize, chooseStep } from '../lib/timeScale';
import { PageHead } from '../components/PageHead';
import { RangeSelect } from '../components/RangePicker';
import { JudgeBanner } from '../components/JudgeBanner';
import { KpiTiles } from '../components/KpiTiles';
import { ChartCard } from '../components/charts/ChartCard';
import type { ChartType } from '../components/charts/chartTheme';
import { DotPlot } from '../components/charts/DotPlot';
import { CountsChart } from '../components/charts/CountsChart';
import { BucketList } from '../components/charts/BucketList';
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
  const { data, dataUpdatedAt, isLoading, isError, error } = useScanEvents(range, true);
  const events = useMemo(() => data?.events ?? [], [data]);
  const queue = useReviewQueue(true).data ?? [];

  const summary = useMemo(() => summarize(events), [events]);
  const multiDay = useMemo(() => isMultiDay(events), [events]);

  // Chart window as of the last fetch, rounded up to the minute so the x axis stays steady between polls.
  const now = new Date(Math.ceil(dataUpdatedAt / 60_000) * 60_000);
  const win = windowOf(range, now);
  const fromMs = win.from.getTime();
  const toMs = (win.toExclusive ?? now).getTime();
  const from = useMemo(() => new Date(fromMs), [fromMs]);
  const to = useMemo(() => new Date(toMs), [toMs]);

  // When the row limit cut the window, the charts shade everything before the oldest loaded event.
  const loadedFrom = data && data.events.length < data.total ? (events[0]?.at ?? null) : null;

  const chartType: ChartType = params.get('chart') === 'counts' ? 'counts' : 'dots';
  const stepMin = chooseStep(from, to, 48);
  const buckets = useMemo(() => bucketize(events, from, to, stepMin), [events, from, to, stepMin]);
  const [bucketStart, setBucketStart] = useState<number | null>(null);
  const bucket = chartType === 'counts' ? (buckets.find((b) => b.start.getTime() === bucketStart) ?? null) : null;

  // The picked event lives in ?event= next to ?range=. It closes if the event leaves the range.
  const selected = events.find((e) => e.id === params.get('event')) ?? null;

  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  const setSelected = (id: string | null) => setParam('event', id);

  const setChartType = (t: ChartType) => {
    setBucketStart(null);
    setParam('chart', t === 'counts' ? 'counts' : null);
  };

  // On small screens the footer can land below the fold.
  const revealFooter = (id: string) =>
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));

  const toggle = (id: string) => {
    const opening = id !== selected?.id;
    setSelected(opening ? id : null);
    if (opening) revealFooter('chart-detail');
  };

  const pickBucket = (start: number) => {
    const opening = start !== bucketStart;
    setBucketStart(opening ? start : null);
    setSelected(null);
    if (opening) revealFooter('bucket-list');
  };

  const eventsSearch = (() => {
    const p = new URLSearchParams(params);
    p.delete('event');
    p.delete('chart');
    const s = p.toString();
    return s ? `?${s}` : '';
  })();

  // Events tab narrowed to exactly one bucket. A To with seconds is inclusive of that second,
  // so end − 1 s covers the bucket up to (not including) its end.
  const bucketSearch = (b: { start: Date; end: Date }) =>
    `?${new URLSearchParams({ range: 'custom', from: toUtcParam(b.start), to: toUtcParam(new Date(b.end.getTime() - 1000)) })}`;

  const detail = selected && (
    <ChartEventPanel
      event={selected}
      multiDay={multiDay}
      userId={userId}
      onNotice={onNotice}
      onClose={() => setSelected(null)}
      eventsLink={{ pathname: `/events/${encodeURIComponent(selected.id)}`, search: eventsSearch }}
    />
  );

  const footer =
    events.length === 0
      ? null
      : (detail ??
        (bucket ? (
          <div id="bucket-list">
            <BucketList
              bucket={bucket}
              multiDay={multiDay}
              onSelectEvent={(id) => {
                setSelected(id);
                revealFooter('chart-detail');
              }}
              onClose={() => setBucketStart(null)}
              eventsLink={{ pathname: '/events', search: bucketSearch(bucket) }}
            />
          </div>
        ) : (
          <p className="muted small chart__hint">
            {chartType === 'dots' ? 'Select an event to view details.' : 'Select a column to list its events.'}
          </p>
        )));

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
              <ChartCard type={chartType} onType={setChartType} footer={footer}>
                {events.length === 0 ? (
                  <div className="empty">No events in this range.</div>
                ) : chartType === 'dots' ? (
                  <DotPlot events={events} from={from} to={to} selectedId={selected?.id ?? null} onSelect={toggle} loadedFrom={loadedFrom} />
                ) : (
                  <CountsChart
                    buckets={buckets}
                    stepMin={stepMin}
                    from={from}
                    to={to}
                    selectedStart={bucket?.start.getTime() ?? null}
                    onSelect={(b) => pickBucket(b.start.getTime())}
                    loadedFrom={loadedFrom}
                  />
                )}
              </ChartCard>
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
