import type { Bucket } from '../../lib/timeScale';

const time = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
const day = (d: Date) => d.toLocaleDateString([], { month: 'short', day: 'numeric' });

/** e.g. "14:00–15:00", "Nov 14, 14:00–15:00", or "Nov 14" for whole-day buckets. */
export function fmtBucket(b: Bucket, multiDay: boolean): string {
  const last = new Date(b.end.getTime() - 1);
  const wholeDays = b.start.getHours() === 0 && b.start.getMinutes() === 0 && b.end.getHours() === 0 && b.end.getMinutes() === 0;
  if (wholeDays) {
    return b.start.toDateString() === last.toDateString() ? day(b.start) : `${day(b.start)} – ${day(last)}`;
  }
  const endLabel = b.end.getHours() === 0 && b.end.getMinutes() === 0 ? '24:00' : time(b.end);
  return `${multiDay ? `${day(b.start)}, ` : ''}${time(b.start)}–${endLabel}`;
}
