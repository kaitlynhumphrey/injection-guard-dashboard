import { useSearchParams } from 'react-router';
import { RANGE_LABELS, type RangeKey } from '../lib/types';

const isRange = (v: string | null): v is RangeKey => v !== null && v in RANGE_LABELS;

/** Date range kept in `?range=` so it survives refreshes and tab switches. Defaults to today. */
export function useRange(): [RangeKey, (r: RangeKey) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get('range');
  const range: RangeKey = isRange(raw) ? raw : 'today';
  const setRange = (r: RangeKey) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (r === 'today') next.delete('range');
        else next.set('range', r);
        return next;
      },
      { replace: true },
    );
  return [range, setRange];
}
