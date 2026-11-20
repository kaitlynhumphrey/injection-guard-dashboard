import { useMemo, type PointerEvent } from 'react';
import { useChartSize } from './useChartSize';
import { useRovingIndex } from '../../../shared/ui/useRovingIndex';
import { fmtEventTime } from '../../../events/format';
import { isMultiDaySpan, timeAxis } from './timeScale';
import { THRESHOLDS, TIERS, tierOf } from '../../../events/tiers';
import type { ScanEvent } from '../../../events/types';
import { ChartFrame } from './ChartFrame';
import { ChartTooltip } from './ChartTooltip';
import { CHART_MARGIN, tierFill, type YTick } from './chartTheme';
import { NotLoaded } from './NotLoaded';

const HIT_RADIUS = 24;

/** Score rules: the baseline, the three tier thresholds (dashed, in tier colour), and the top. */
const SCORE_RULES: Omit<YTick, 'pos'>[] = [
  { label: 0, kind: 'baseline' },
  { label: THRESHOLDS.ask, kind: 'threshold', color: TIERS.ask.bar },
  { label: THRESHOLDS.critical, kind: 'threshold', color: TIERS.critical.bar },
  { label: THRESHOLDS.block, kind: 'threshold', color: TIERS.blocked.bar },
  { label: 100, kind: 'grid' },
];

interface Props {
  events: ScanEvent[]; // oldest first
  from: Date;
  to: Date;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** When the row limit cut the window, the oldest loaded event's time; earlier is shaded. */
  loadedFrom?: Date | null;
}

interface Pt {
  ev: ScanEvent;
  i: number;
  x: number;
  y: number;
}

/** One dot per event at its real time (x) and score (y). Scales to thousands of events. */
export function DotPlot({ events, from, to, selectedId, onSelect, loadedFrom }: Props) {
  const size = useChartSize();
  const { width, plotW, plotH } = size;
  const multiDay = isMultiDaySpan(from, to);
  const span = Math.max(1, to.getTime() - from.getTime());
  const xOf = (d: Date) => ((d.getTime() - from.getTime()) / span) * plotW;
  const yOf = (score: number) => plotH - (score / 100) * plotH;

  const pts = useMemo<Pt[]>(() => {
    const t0 = from.getTime();
    const tSpan = Math.max(1, to.getTime() - t0);
    return events.map((ev, i) => ({ ev, i, x: ((ev.at.getTime() - t0) / tSpan) * plotW, y: plotH - (ev.score / 100) * plotH }));
  }, [events, from, to, plotW, plotH]);

  // Draw clean dots first, then flagged ones by score so the riskiest sit on top.
  const drawOrder = useMemo(() => [...pts].sort((a, b) => a.ev.score - b.ev.score), [pts]);

  const sel = pts.find((p) => p.ev.id === selectedId) ?? null;
  const nav = useRovingIndex(pts.length, (i) => onSelect(pts[i].ev.id), () => sel?.i ?? null);
  const hot = nav.active !== null ? pts[nav.active] : null;

  // Nearest dot within HIT_RADIUS px, so the pointer doesn't have to land on an 8px mark.
  const nearest = (px: number, py: number): number | null => {
    let best: number | null = null;
    let bestD = HIT_RADIUS * HIT_RADIUS;
    for (const p of pts) {
      const d = (p.x - px) ** 2 + (p.y - py) ** 2;
      if (d <= bestD) {
        bestD = d;
        best = p.i;
      }
    }
    return best;
  };

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    nav.setActive(nearest(e.clientX - r.left - CHART_MARGIN.left, e.clientY - r.top - CHART_MARGIN.top));
  };

  return (
    <ChartFrame
      size={size}
      label={`Risk score per event, ${events.length} events. Use the arrow keys to move between events and Enter to open one.`}
      yTicks={SCORE_RULES.map((r) => ({ ...r, pos: yOf(r.label) }))}
      xTicks={timeAxis(from, to, plotW, multiDay)}
      svgProps={{
        ...nav.keyProps,
        onPointerMove,
        onPointerLeave: () => nav.setActive(null),
        onClick: () => hot && onSelect(hot.ev.id),
        style: { cursor: hot ? 'pointer' : 'default' },
      }}
      background={loadedFrom && loadedFrom > from && <NotLoaded width={xOf(loadedFrom)} height={plotH} />}
      overlay={
        hot && (
          <ChartTooltip x={CHART_MARGIN.left + hot.x} y={CHART_MARGIN.top + hot.y} width={width}>
            <div className="chart-tip__value">{hot.ev.score}</div>
            <div className="chart-tip__name mono">{hot.ev.sourceLabel}</div>
            <div className="chart-tip__meta">
              {tierOf(hot.ev.score).label} · {hot.ev.tool} · {fmtEventTime(hot.ev.at, multiDay)}
            </div>
          </ChartTooltip>
        )
      }
      announce={
        hot
          ? `${hot.ev.sourceLabel}, score ${hot.ev.score}, ${tierOf(hot.ev.score).label}, ${fmtEventTime(hot.ev.at, multiDay)}`
          : ''
      }
    >
      {drawOrder.map((p) => {
        const tier = tierOf(p.ev.score).key;
        const r = tier === 'clean' ? 3.5 : 4.5;
        return (
          <circle
            key={p.ev.id}
            cx={p.x}
            cy={p.y}
            r={p.i === nav.active ? r + 2 : r}
            className="chart-dot"
            style={{ fill: tierFill(tier) }}
          />
        );
      })}
      {sel && <circle cx={sel.x} cy={sel.y} r={9} className="chart-dot-ring" />}
    </ChartFrame>
  );
}
