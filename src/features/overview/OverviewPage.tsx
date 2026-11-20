import { useMemo } from 'react';
import { useReviewQueue, useWindowEvents } from '../../events/data/useScanEvents';
import { useRange } from '../../range/useRange';
import { isMultiDay, summarize } from '../../events/summary';
import { isLive } from '../../range/range';
import { PageHead } from '../../shared/ui/PageHead';
import { RangeSelect } from '../../range/RangePicker';
import { JudgeBanner } from './JudgeBanner';
import { KpiTiles } from './KpiTiles';
import { OverviewChart } from './chart/OverviewChart';
import { SignalsCard, TiersCard } from './SideCards';
import { WindowEventsState } from '../../events/WindowEventsState';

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
