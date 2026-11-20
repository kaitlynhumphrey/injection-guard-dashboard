import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useReviewQueue, useScanEvents } from '../hooks/useScanEvents';
import { useRange } from '../hooks/useRange';
import { isMultiDay, summarize } from '../lib/summary';
import { fmtDate } from '../lib/format';
import { PageHead, RangeSelect } from '../components/PageHead';
import { JudgeBanner } from '../components/JudgeBanner';
import { KpiTiles } from '../components/KpiTiles';
import { RiskChart } from '../components/RiskChart';
import { SignalsCard, TiersCard } from '../components/SideCards';
import { EventsError } from './EventsError';

export function OverviewPage() {
  const [range, setRange] = useRange();
  const navigate = useNavigate();
  const { data: events = [], isLoading, isError, error } = useScanEvents(range, true);
  const queue = useReviewQueue(true).data ?? [];

  const summary = useMemo(() => summarize(events), [events]);
  const multiDay = useMemo(() => isMultiDay(events), [events]);

  // A chart point opens that event on the Events tab, keeping the range.
  const openEvent = (id: string) =>
    navigate({ pathname: `/events/${encodeURIComponent(id)}`, search: window.location.search });

  return (
    <>
      <PageHead
        title="Overview"
        subtitle={<>Prompt-injection scans from OpenClaw tool calls · {fmtDate(new Date())} · refreshes every 15 s</>}
        actions={<RangeSelect value={range} onChange={setRange} />}
      />

      {isError && <EventsError error={error} />}

      {isLoading ? (
        <div className="card empty">Loading scan events…</div>
      ) : (
        <>
          <JudgeBanner errors={summary.judgeErrors} judgedReads={summary.judgedReads} detail={summary.latestJudgeError} />
          <KpiTiles s={summary} queue={queue} />
          <section className="row">
            <div className="row__main">
              <RiskChart events={events} selectedId={summary.peak?.id ?? null} onSelect={openEvent} multiDay={multiDay} />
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
