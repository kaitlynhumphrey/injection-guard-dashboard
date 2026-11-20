import { useId } from 'react';

/**
 * Hatched area marking the part of the window whose events weren't loaded
 * (the row limit keeps the newest), so it can't be mistaken for "no activity".
 */
export function NotLoaded({ width, height }: { width: number; height: number }) {
  const id = `nl-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  if (width <= 0) return null;
  return (
    <g className="chart-notloaded" pointerEvents="none">
      <defs>
        <pattern id={id} width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={8} className="chart-notloaded__hatch" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={width} height={height} className="chart-notloaded__fill" />
      <rect x={0} y={0} width={width} height={height} fill={`url(#${id})`} />
      {width > 130 && (
        <text x={width / 2} y={height / 2} className="chart-notloaded__label" textAnchor="middle" dominantBaseline="middle">
          Older events not loaded
        </text>
      )}
    </g>
  );
}
