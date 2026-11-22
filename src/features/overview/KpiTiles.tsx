import { Link } from 'react-router';
import { useTimeRangeSearch } from '../../shared/useSearchState';
import type { Summary } from '../../events/summary';
import { fmtAgo } from '../../events/format';
import type { ScanEvent } from '../../events/types';
import { ArrowRight, Bot, Gauge, Inbox, Warning } from '../../shared/ui/Icons';

export function KpiTiles({ s, queue }: { s: Summary; queue: ScanEvent[] }) {
  const toolNote =
    s.flaggedTools.length === 1 ? <>All <code>{s.flaggedTools[0]}</code></> : `${s.flaggedTools.length} tools`;
  const oldest = queue[0];
  const search = useTimeRangeSearch(); // keep the time window when switching tabs

  return (
    <section aria-label="Key numbers" className="kpis">
      <Link to={{ pathname: '/review', search }} className="card kpi kpi--link">
        <div className="kpi__label">Waiting for review <Inbox /></div>
        <div className="kpi__value" style={{ color: queue.length ? 'var(--queue-fg)' : undefined }}>{queue.length}</div>
        <div className="kpi__note">
          {oldest ? (
            <>
              Oldest {fmtAgo(oldest.at)} · <span className="kpi__more">Review <ArrowRight /></span>
            </>
          ) : (
            'Queue is empty'
          )}
        </div>
      </Link>

      <div className="card kpi">
        <div className="kpi__label">Flagged tool calls <Warning size={16} /></div>
        <div className="kpi__value">{s.flagged}</div>
        <div className="kpi__note">{s.flagged ? <>{toolNote} · of {s.total} logged</> : `of ${s.total} logged`}</div>
      </div>

      <div className="card kpi">
        <div className="kpi__label">Average risk score <Gauge /></div>
        <div className="kpi__value">
          {s.avgScore ?? '—'} <span className="kpi__unit">/ 100</span>
        </div>
        <div className="kpi__note">{s.peak ? `Peak ${s.peak.score} · ${s.peak.sourceLabel}` : 'No flagged calls'}</div>
      </div>

      <div className="card kpi">
        <div className="kpi__label">Judge errors <Bot /></div>
        <div className="kpi__value" style={{ color: s.judgeErrors ? 'var(--warn-icon)' : undefined }}>{s.judgeErrors}</div>
        <div className="kpi__note">JUDGE-ERR{s.judgeErrorPoints != null && ` · +${s.judgeErrorPoints} each`}</div>
      </div>
    </section>
  );
}
