import { useMemo } from 'react';
import { useReviewQueue, useWindowEvents } from '../hooks/useScanEvents';
import { useRange } from '../hooks/useRange';
import { isMultiDay, summarize } from '../lib/summary';
import { isLive } from '../lib/range';
import { PageHead } from '../components/PageHead';
import { RangeSelect } from '../components/RangePicker';
import { JudgeBanner } from '../components/JudgeBanner';
import { KpiTiles } from '../components/KpiTiles';
import { OverviewChart } from '../components/charts/OverviewChart';
import { SignalsCard, TiersCard } from '../components/SideCards';
import { WindowEventsState } from '../components/WindowEventsState';

export function OverviewPage() {
  const [range, setRange] = useRange();
  const windowEvents = useWindowEvents(range);
  const { data, events, dataUpdatedAt } = windowEvents;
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

      <WindowEventsState state={windowEvents}>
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
      </WindowEventsState>
    </>
  );
}
