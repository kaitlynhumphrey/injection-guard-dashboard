import { useLocation, useNavigate, useSearchParams } from 'react-router';

/** Search params that make up the time window; the only ones carried between tabs. */
const RANGE_PARAMS = ['range', 'from', 'to'] as const;

type Patch = Record<string, string | null>;

/** Set or clear some search params, keeping the rest. Replaces the history entry. */
export function useSetSearch() {
  const [, setParams] = useSearchParams();
  return (patch: Patch) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(patch)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
}

/** One search param as state, e.g. ?event=<id>. */
export function useSearchParam(key: string): [string | null, (value: string | null) => void] {
  const [params] = useSearchParams();
  const setSearch = useSetSearch();
  return [params.get(key), (value) => setSearch({ [key]: value })];
}

/** The current time window as a search string ("" for the default), for links to another tab. */
export function useTimeRangeSearch(): string {
  const { search } = useLocation();
  const current = new URLSearchParams(search);
  const kept = new URLSearchParams();
  for (const key of RANGE_PARAMS) {
    const value = current.get(key);
    if (value) kept.set(key, value);
  }
  const s = kept.toString();
  return s ? `?${s}` : '';
}

/** Change the path but keep the search (e.g. ?range=…), replacing the history entry. */
export function useNavigateKeepingSearch() {
  const navigate = useNavigate();
  const { search } = useLocation();
  return (pathname: string) => navigate({ pathname, search }, { replace: true });
}
