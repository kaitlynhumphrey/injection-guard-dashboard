import { describe, expect, it } from 'vitest';
import { pageContaining, pageOf } from './paging';

const items = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `e${i}` }));

describe('pageOf', () => {
  it('slices a full page and reports 1-based positions', () => {
    const p = pageOf(items(250), 1, 100);
    expect(p.rows.map((x) => x.id)[0]).toBe('e100');
    expect(p.rows).toHaveLength(100);
    expect(p).toMatchObject({ page: 1, pageCount: 3, first: 101, last: 200, total: 250 });
  });

  it('returns a short last page', () => {
    expect(pageOf(items(250), 2, 100)).toMatchObject({ first: 201, last: 250 });
  });

  it('clamps a page past the end, e.g. after the filter shrinks the list', () => {
    expect(pageOf(items(30), 5, 100)).toMatchObject({ page: 0, first: 1, last: 30 });
    expect(pageOf(items(30), -1, 100).page).toBe(0);
  });

  it('handles an empty list as one empty page', () => {
    expect(pageOf([], 0, 100)).toMatchObject({ rows: [], page: 0, pageCount: 1, first: 0, last: 0, total: 0 });
  });
});

describe('pageContaining', () => {
  it('finds the page holding an id', () => {
    expect(pageContaining(items(250), 'e0', 100)).toBe(0);
    expect(pageContaining(items(250), 'e199', 100)).toBe(1);
    expect(pageContaining(items(250), 'e200', 100)).toBe(2);
  });

  it('falls back to the first page', () => {
    expect(pageContaining(items(250), 'missing', 100)).toBe(0);
    expect(pageContaining(items(250), null, 100)).toBe(0);
  });
});
