import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useElementWidth } from '../../hooks/useElementWidth';
import { fmtEventTime } from '../../lib/format';
import { chooseStep, fmtTick, isMultiDaySpan, ticks } from '../../lib/timeScale';
import { THRESHOLDS, TIERS, tierOf } from '../../lib/tiers';
import type { ScanEvent } from '../../lib/types';
import { ChartTooltip } from './ChartTooltip';
import { tierFill } from './chartTheme';
import { NotLoaded } from './NotLoaded';

const H = 240;
const M = { top: 12, right: 12, bottom: 26, left: 36 };
const HIT_RADIUS = 24;
const Y_TICKS = [0, THRESHOLDS.ask, THRESHOLDS.critical, THRESHOLDS.block, 100];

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
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = H - M.top - M.bottom;
  const multiDay = isMultiDaySpan(from, to);

  const pts = useMemo<Pt[]>(() => {
    const t0 = from.getTime();
    const span = Math.max(1, to.getTime() - t0);
    return events.map((ev, i) => ({
      ev,
      i,
      x: ((ev.at.getTime() - t0) / span) * plotW,
      y: plotH - (ev.score / 100) * plotH,
    }));
  }, [events, from, to, plotW, plotH]);

  // Draw clean dots first, then flagged ones by score so the riskiest sit on top.
  const drawOrder = useMemo(() => [...pts].sort((a, b) => a.ev.score - b.ev.score), [pts]);

  const step = chooseStep(from, to, Math.max(3, Math.floor(plotW / 64)));
  const xTicks = ticks(from, to, step);
  const xOf = (d: Date) => ((d.getTime() - from.getTime()) / Math.max(1, to.getTime() - from.getTime())) * plotW;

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

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setActive(nearest(e.clientX - r.left - M.left, e.clientY - r.top - M.top));
  };

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (pts.length === 0) return;
    const cur = active ?? pts.length - 1;
    const moves: Record<string, number> = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: pts.length - 1 };
    if (e.key in moves) {
      e.preventDefault();
      setActive(Math.min(pts.length - 1, Math.max(0, moves[e.key])));
    } else if ((e.key === 'Enter' || e.key === ' ') && active !== null) {
      e.preventDefault();
      onSelect(pts[active].ev.id);
    }
  };

  const hot = active !== null ? pts[active] : null;
  const sel = pts.find((p) => p.ev.id === selectedId) ?? null;
  const describe = (ev: ScanEvent) =>
    `${ev.sourceLabel}, score ${ev.score}, ${tierOf(ev.score).label}, ${fmtEventTime(ev.at, multiDay)}`;

  return (
    <div ref={wrapRef} className="chart-plot">
      {width > 0 && (
        <svg
          width={width}
          height={H}
          className="chart-svg"
          role="group"
          tabIndex={0}
          aria-label={`Risk score per event, ${events.length} events. Use the arrow keys to move between events and Enter to open one.`}
          onPointerMove={onMove}
          onPointerLeave={() => setActive(null)}
          onClick={() => hot && onSelect(hot.ev.id)}
          onKeyDown={onKey}
          onFocus={() => setActive((a) => a ?? (sel ? sel.i : pts.length ? pts.length - 1 : null))}
          onBlur={() => setActive(null)}
          style={{ cursor: hot ? 'pointer' : 'default' }}
        >
          <g transform={`translate(${M.left},${M.top})`}>
            {Y_TICKS.map((v) => {
              const y = plotH - (v / 100) * plotH;
              const tier = v === THRESHOLDS.block ? TIERS.blocked : v === THRESHOLDS.critical ? TIERS.critical : v === THRESHOLDS.ask ? TIERS.ask : null;
              return (
                <g key={v}>
                  {tier ? (
                    <line x1={0} x2={plotW} y1={y} y2={y} className="chart-threshold" style={{ stroke: tier.bar }} />
                  ) : (
                    <line x1={0} x2={plotW} y1={y} y2={y} className={v === 0 ? 'chart-baseline' : 'chart-grid'} />
                  )}
                  <text x={-8} y={y} className="chart-label" textAnchor="end" dominantBaseline="middle">{v}</text>
                </g>
              );
            })}
            {loadedFrom && loadedFrom > from && <NotLoaded width={xOf(loadedFrom)} height={plotH} />}
            {xTicks.map((t) => (
              <text key={t.getTime()} x={xOf(t)} y={plotH + 18} className="chart-label" textAnchor="middle">
                {fmtTick(t, step, multiDay)}
              </text>
            ))}
            {drawOrder.map((p) => {
              const tier = tierOf(p.ev.score).key;
              const r = tier === 'clean' ? 3.5 : 4.5;
              return (
                <circle
                  key={p.ev.id}
                  cx={p.x}
                  cy={p.y}
                  r={p.i === active ? r + 2 : r}
                  className="chart-dot"
                  style={{ fill: tierFill(tier) }}
                />
              );
            })}
            {sel && <circle cx={sel.x} cy={sel.y} r={9} className="chart-dot-ring" />}
          </g>
        </svg>
      )}
      {hot && (
        <ChartTooltip x={M.left + hot.x} y={M.top + hot.y} width={width}>
          <div className="chart-tip__value">{hot.ev.score}</div>
          <div className="chart-tip__name mono">{hot.ev.sourceLabel}</div>
          <div className="chart-tip__meta">
            {tierOf(hot.ev.score).label} · {hot.ev.tool} · {fmtEventTime(hot.ev.at, multiDay)}
          </div>
        </ChartTooltip>
      )}
      <div className="sr-only" aria-live="polite">{hot ? describe(hot.ev) : ''}</div>
    </div>
  );
}
