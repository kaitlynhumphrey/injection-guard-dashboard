import { useState, type KeyboardEvent } from 'react';
import { useElementWidth } from '../../hooks/useElementWidth';
import { chooseStep, fmtTick, isMultiDaySpan, niceMax, ticks, TIER_ORDER, type Bucket } from '../../lib/timeScale';
import { TIERS } from '../../lib/tiers';
import { ChartTooltip } from './ChartTooltip';
import { fmtBucket } from './bucketFormat';
import { tierFill } from './chartTheme';
import { NotLoaded } from './NotLoaded';

const H = 240;
const M = { top: 12, right: 12, bottom: 26, left: 36 };
const GAP = 2; // surface gap between stacked segments and between columns
const MAX_BAR = 48;

/** Rect with only the top corners rounded (the data end), anchored to the baseline. */
function topRounded(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

interface Props {
  buckets: Bucket[];
  stepMin: number;
  from: Date;
  to: Date;
  selectedStart: number | null;
  onSelect: (b: Bucket) => void;
  /** When the row limit cut the window, the oldest loaded event's time; earlier is shaded. */
  loadedFrom?: Date | null;
}

/** Events per time bucket, stacked by tier. For spotting surges in big windows. */
export function CountsChart({ buckets, stepMin, from, to, selectedStart, onSelect, loadedFrom }: Props) {
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = H - M.top - M.bottom;
  const multiDay = isMultiDaySpan(from, to);

  const yMax = niceMax(Math.max(0, ...buckets.map((b) => b.total)));
  const yTicks = [0, yMax / 2, yMax].filter((v) => Number.isInteger(v));
  const band = buckets.length ? plotW / buckets.length : 0;
  const barW = Math.max(1, Math.min(MAX_BAR, band - GAP));
  const t0 = buckets[0]?.start.getTime() ?? from.getTime();
  const tEnd = buckets[buckets.length - 1]?.end.getTime() ?? to.getTime();
  const xOf = (d: Date) => ((d.getTime() - t0) / Math.max(1, tEnd - t0)) * plotW;

  // Axis labels on boundaries at least as coarse as the buckets.
  const tickStep = Math.max(stepMin, chooseStep(new Date(t0), new Date(tEnd), Math.max(3, Math.floor(plotW / 64))));
  const xTicks = ticks(new Date(t0), new Date(tEnd), tickStep);

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!buckets.length) return;
    const cur = active ?? buckets.length - 1;
    const moves: Record<string, number> = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: buckets.length - 1 };
    if (e.key in moves) {
      e.preventDefault();
      setActive(Math.min(buckets.length - 1, Math.max(0, moves[e.key])));
    } else if ((e.key === 'Enter' || e.key === ' ') && active !== null) {
      e.preventDefault();
      onSelect(buckets[active]);
    }
  };

  const hot = active !== null ? buckets[active] : null;
  const describe = (b: Bucket) =>
    `${fmtBucket(b, multiDay)}: ${b.total} events` +
    TIER_ORDER.filter((k) => b.counts[k]).map((k) => `, ${b.counts[k]} ${TIERS[k].label}`).join('');

  return (
    <div ref={wrapRef} className="chart-plot">
      {width > 0 && (
        <svg
          width={width}
          height={H}
          className="chart-svg"
          role="group"
          tabIndex={0}
          aria-label={`Events over time, stacked by tier, ${buckets.length} columns. Use the arrow keys to move between columns and Enter to list a column's events.`}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onFocus={() => setActive((a) => a ?? buckets.length - 1)}
          onBlur={() => setActive(null)}
        >
          <g transform={`translate(${M.left},${M.top})`}>
            {yTicks.map((v) => {
              const y = plotH - (v / yMax) * plotH;
              return (
                <g key={v}>
                  <line x1={0} x2={plotW} y1={y} y2={y} className={v === 0 ? 'chart-baseline' : 'chart-grid'} />
                  <text x={-8} y={y} className="chart-label" textAnchor="end" dominantBaseline="middle">{v}</text>
                </g>
              );
            })}
            {loadedFrom && loadedFrom.getTime() > t0 && <NotLoaded width={xOf(loadedFrom)} height={plotH} />}
            {xTicks.map((t) => (
              <text key={t.getTime()} x={xOf(t)} y={plotH + 18} className="chart-label" textAnchor="middle">
                {fmtTick(t, tickStep, multiDay)}
              </text>
            ))}
            {buckets.map((b, i) => {
              const bx = i * band;
              const x = bx + (band - barW) / 2;
              const on = b.start.getTime() === selectedStart;
              // Stack bottom-up; every segment but the top gives up GAP px of surface.
              const present = TIER_ORDER.filter((k) => b.counts[k] > 0);
              let y = plotH;
              return (
                <g key={b.start.getTime()}>
                  {(on || i === active) && (
                    <rect x={bx} y={0} width={band} height={plotH} className={on ? 'chart-band chart-band--on' : 'chart-band'} />
                  )}
                  {present.map((k, j) => {
                    const h = Math.max(1, (b.counts[k] / yMax) * plotH);
                    y -= h;
                    const top = j === present.length - 1;
                    const segH = top ? h : Math.max(1, h - GAP);
                    return top ? (
                      <path key={k} d={topRounded(x, y, barW, segH, 4)} style={{ fill: tierFill(k) }} />
                    ) : (
                      <rect key={k} x={x} y={y + (h - segH)} width={barW} height={segH} style={{ fill: tierFill(k) }} />
                    );
                  })}
                  {/* Hit target: the whole column band, not just the painted bar. */}
                  <rect
                    x={bx}
                    y={0}
                    width={band}
                    height={plotH}
                    fill="transparent"
                    style={{ cursor: b.total ? 'pointer' : 'default' }}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => b.total && onSelect(b)}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      )}
      {hot && (
        <ChartTooltip
          x={M.left + (active! + 0.5) * band}
          y={M.top + plotH - (hot.total / yMax) * plotH}
          width={width}
        >
          <div className="chart-tip__value">{hot.total.toLocaleString()} events</div>
          <div className="chart-tip__meta">{fmtBucket(hot, multiDay)}</div>
          {loadedFrom && hot.start < loadedFrom && (
            <div className="chart-tip__meta">{hot.end <= loadedFrom ? 'Not loaded (row limit)' : 'Partly loaded (row limit)'}</div>
          )}
          {[...TIER_ORDER].reverse().filter((k) => hot.counts[k]).map((k) => (
            <div key={k} className="chart-tip__row">
              <i className="chart-tip__key" style={{ background: tierFill(k) }} />
              <span>{TIERS[k].label}</span>
              <strong>{hot.counts[k].toLocaleString()}</strong>
            </div>
          ))}
        </ChartTooltip>
      )}
      <div className="sr-only" aria-live="polite">{hot ? describe(hot) : ''}</div>
    </div>
  );
}
