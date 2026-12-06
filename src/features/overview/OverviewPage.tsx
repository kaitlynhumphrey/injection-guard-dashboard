import { useMemo } from 'react';
import { useReviewQueue, useWindowEvents } from '../../events/data/useScanEvents';
import { useTimeRange } from '../../timeRange/useTimeRange';
import { isMultiDay, summarize } from '../../events/summary';
import { isLive } from '../../timeRange/timeRange';
import { PageHead } from '../../shared/ui/PageHead';
import { TimeRangePicker } from '../../timeRange/TimeRangePicker';
import { JudgeBanner } from './JudgeBanner';
import { KpiTiles } from './KpiTiles';
import { OverviewChart } from './chart/OverviewChart';
import { DetectionsCard } from './DetectionsCard';
import { OutcomesCard } from './OutcomesCard';
import { TopSourcesCard } from './TopSourcesCard';
import { WindowEventsState } from '../../events/WindowEventsState';

export function OverviewPage() {
  const [range, setRange] = useTimeRange();
  const windowEvents = useWindowEvents(range);
  const { data, events, dataUpdatedAt } = windowEvents;
  const queue = useReviewQueue().data ?? [];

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
        actions={<TimeRangePicker value={range} onChange={setRange} />}
      />

      <WindowEventsState state={windowEvents}>
        <JudgeBanner errors={summary.judgeErrors} judgedReads={summary.judgedReads} detail={summary.latestJudgeError} />
        <KpiTiles s={summary} queue={queue} />
        {/* Two independent columns, so a card only moves when the one above it grows. */}
        <section className="columns">
          <div className="columns__col">
            <OverviewChart range={range} result={data} fetchedAt={dataUpdatedAt} multiDay={multiDay} />
            <TopSourcesCard events={events} />
          </div>
          <div className="columns__col">
            <OutcomesCard events={events} />
            <DetectionsCard s={summary} />
          </div>
        </section>
      </WindowEventsState>
    </>
  );
}
