import { useMemo } from 'react';
import { useReviewQueue, useScanEvents } from '../hooks/useScanEvents';
import { useRange } from '../hooks/useRange';
import { isMultiDay, summarize } from '../lib/summary';
import { isLive } from '../lib/range';
import { PageHead } from '../components/PageHead';
import { RangeSelect } from '../components/RangePicker';
import { JudgeBanner } from '../components/JudgeBanner';
import { KpiTiles } from '../components/KpiTiles';
import { OverviewChart } from '../components/charts/OverviewChart';
import { SignalsCard, TiersCard } from '../components/SideCards';
import { RowLimitNotice } from '../components/RowLimitNotice';
import { EventsError } from './EventsError';

export function OverviewPage() {
  const [range, setRange] = useRange();
  const { data, dataUpdatedAt, isLoading, isError, error } = useScanEvents(range, true);
  const events = useMemo(() => data?.events ?? [], [data]);
  const queue = useReviewQueue(true).data ?? [];

  const summary = useMemo(() => summarize(events), [events]);
  const multiDay = useMemo(() => isMultiDay(events), [events]);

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
              <OverviewChart range={range} result={data} fetchedAt={dataUpdatedAt} multiDay={multiDay} />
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
