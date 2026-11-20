import { useSearchParams } from 'react-router';
import { parseUtcParam, toUtcParam } from '../lib/range';
import { useSetSearch } from './useSearchState';
import { RANGE_LABELS, type PresetKey, type Range } from '../lib/types';

const isPreset = (v: string | null): v is PresetKey => v !== null && v !== 'custom' && v in RANGE_LABELS;
const TODAY: Range = { key: 'today' };

/** Read the range from the URL. Missing or broken values fall back to Today. */
export function rangeFromParams(params: URLSearchParams): Range {
  const key = params.get('range');
  if (isPreset(key)) return { key };
  if (key === 'custom') {
    const from = parseUtcParam(params.get('from'));
    const to = parseUtcParam(params.get('to'));
    if (from && to && from <= to) return { key: 'custom', from, to };
  }
  return TODAY;
}

/**
 * The time window, kept in the URL (?range=7d, or ?range=custom&from=…Z&to=…Z in UTC)
 * so it survives refreshes, tab switches and shared links across time zones.
 */
export function useRange(): [Range, (r: Range) => void] {
  const [params] = useSearchParams();
  const setSearch = useSetSearch();
  const setRange = (r: Range) =>
    setSearch({
      range: r.key === 'today' ? null : r.key,
      from: r.key === 'custom' ? toUtcParam(r.from) : null,
      to: r.key === 'custom' ? toUtcParam(r.to) : null,
    });
  return [rangeFromParams(params), setRange];
}
