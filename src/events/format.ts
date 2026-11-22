// All times come from Supabase in UTC; toLocale* renders them in the reviewer's local zone.
const fmtTime = (d: Date) =>
  d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

export const fmtDateTime = (d: Date) =>
  `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${fmtTime(d)}`;

/** Always to the second (for audits); with the date too when events span more than one day. */
export function fmtEventTime(d: Date, multiDay: boolean) {
  return multiDay ? fmtDateTime(d) : fmtTime(d);
}

/** Exact UTC timestamp for hover text, e.g. "2026-11-14T21:00:05.123Z (UTC)". */
export const fmtUtc = (d: Date) => `${d.toISOString()} (UTC)`;

export function fmtAgo(d: Date, now = Date.now()) {
  const s = Math.max(0, Math.round((now - d.getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ${m % 60} min ago`;
  return `${Math.floor(h / 24)} days ago`;
}
