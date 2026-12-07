/** Rows per page in the Events table. Keeps the DOM small even when the window holds 2000 rows. */
export const PAGE_SIZE = 100;

export interface Page<T> {
  rows: T[];
  /** Zero-based, clamped into range. */
  page: number;
  pageCount: number;
  /** One-based positions of the first and last row shown; both 0 when there are no rows. */
  first: number;
  last: number;
  total: number;
}

/** Slices one page out of `items`. An out-of-range page is clamped, so a shrinking list never shows an empty page. */
export function pageOf<T>(items: T[], page: number, size = PAGE_SIZE): Page<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(0, Math.floor(page)), pageCount - 1);
  const rows = items.slice(p * size, (p + 1) * size);
  return {
    rows,
    page: p,
    pageCount,
    first: total === 0 ? 0 : p * size + 1,
    last: p * size + rows.length,
    total,
  };
}

/** The page that holds the item with this id, or 0 when it isn't in the list. */
export function pageContaining<T extends { id: string }>(items: T[], id: string | null, size = PAGE_SIZE): number {
  const i = id ? items.findIndex((x) => x.id === id) : -1;
  return i < 0 ? 0 : Math.floor(i / size);
}
