import { useChartSize } from '../../hooks/useChartSize';
import { useRovingIndex } from '../../hooks/useRovingIndex';
import { isMultiDaySpan, niceMax, timeAxis, TIER_ORDER, type Bucket } from '../../lib/timeScale';
import { TIERS } from '../../lib/tiers';
import { ChartFrame } from './ChartFrame';
import { ChartTooltip } from './ChartTooltip';
import { fmtBucket } from './bucketFormat';
import { CHART_MARGIN, tierFill, type YTick } from './chartTheme';
import { NotLoaded } from './NotLoaded';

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
  const size = useChartSize();
  const { width, plotW, plotH } = size;
  const multiDay = isMultiDaySpan(from, to);

  // The x axis runs over the buckets' aligned edges, which can start a little before `from`.
  const start = buckets[0]?.start ?? from;
  const end = buckets[buckets.length - 1]?.end ?? to;
  const xOf = (d: Date) => ((d.getTime() - start.getTime()) / Math.max(1, end.getTime() - start.getTime())) * plotW;
  const band = buckets.length ? plotW / buckets.length : 0;
  const barW = Math.max(1, Math.min(MAX_BAR, band - GAP));

  const yMax = niceMax(Math.max(0, ...buckets.map((b) => b.total)));
  const yOf = (count: number) => plotH - (count / yMax) * plotH;
  const yTicks: YTick[] = [0, yMax / 2, yMax]
    .filter((v) => Number.isInteger(v))
    .map((v) => ({ label: v, pos: yOf(v), kind: v === 0 ? 'baseline' : 'grid' }));

  const nav = useRovingIndex(buckets.length, (i) => onSelect(buckets[i]));
  const hot = nav.active !== null ? buckets[nav.active] : null;

  return (
    <ChartFrame
      size={size}
      label={`Events over time, stacked by tier, ${buckets.length} columns. Use the arrow keys to move between columns and Enter to list a column's events.`}
      yTicks={yTicks}
      xTicks={timeAxis(start, end, plotW, multiDay, stepMin)}
      svgProps={{ ...nav.keyProps, onPointerLeave: () => nav.setActive(null) }}
      background={loadedFrom && loadedFrom > start && <NotLoaded width={xOf(loadedFrom)} height={plotH} />}
      overlay={
        hot && (
          <ChartTooltip x={CHART_MARGIN.left + (nav.active! + 0.5) * band} y={CHART_MARGIN.top + yOf(hot.total)} width={width}>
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
        )
      }
      announce={
        hot
          ? `${fmtBucket(hot, multiDay)}: ${hot.total} events` +
            TIER_ORDER.filter((k) => hot.counts[k]).map((k) => `, ${hot.counts[k]} ${TIERS[k].label}`).join('')
          : ''
      }
    >
      {buckets.map((b, i) => (
        <g key={b.start.getTime()}>
          {(b.start.getTime() === selectedStart || i === nav.active) && (
            <rect
              x={i * band}
              y={0}
              width={band}
              height={plotH}
              className={b.start.getTime() === selectedStart ? 'chart-band chart-band--on' : 'chart-band'}
            />
          )}
          <StackedColumn bucket={b} x={i * band + (band - barW) / 2} width={barW} plotH={plotH} yMax={yMax} />
          {/* Hit target: the whole column band, not just the painted bar. */}
          <rect
            x={i * band}
            y={0}
            width={band}
            height={plotH}
            fill="transparent"
            style={{ cursor: b.total ? 'pointer' : 'default' }}
            onPointerEnter={() => nav.setActive(i)}
            onClick={() => b.total && onSelect(b)}
          />
        </g>
      ))}
    </ChartFrame>
  );
}

/** One column, stacked bottom-up by tier. Every segment but the top gives up GAP px of surface. */
function StackedColumn({ bucket, x, width, plotH, yMax }: { bucket: Bucket; x: number; width: number; plotH: number; yMax: number }) {
  const heights = TIER_ORDER.filter((k) => bucket.counts[k] > 0).map((k) => ({
    k,
    h: Math.max(1, (bucket.counts[k] / yMax) * plotH),
  }));
  // Each segment's top edge: the baseline minus everything stacked up to and including it.
  const segments = heights.map((s, j) => ({ ...s, y: plotH - heights.slice(0, j + 1).reduce((sum, t) => sum + t.h, 0) }));
  return (
    <>
      {segments.map(({ k, h, y }, j) => {
        const top = j === segments.length - 1;
        const segH = top ? h : Math.max(1, h - GAP);
        return top ? (
          <path key={k} d={topRounded(x, y, width, segH, 4)} style={{ fill: tierFill(k) }} />
        ) : (
          <rect key={k} x={x} y={y + (h - segH)} width={width} height={segH} style={{ fill: tierFill(k) }} />
        );
      })}
    </>
  );
}
