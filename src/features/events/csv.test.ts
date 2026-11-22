import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from './csv';
import { makeEvent } from '../../test/makeEvent';

describe('csvCell', () => {
  it('neutralises spreadsheet formulas in attacker-controlled text', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('+SUM(A1)')).toBe("'+SUM(A1)");
    expect(csvCell('-2')).toBe("'-2");
    expect(csvCell('@cmd')).toBe("'@cmd");
    expect(csvCell('\tx')).toBe("'\tx");
  });

  it('quotes commas, quotes and newlines', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('line1\nline2')).toBe('"line1\nline2"');
    expect(csvCell('=a,b')).toBe(`"'=a,b"`);
  });

  it('writes empty cells for null and plain text for numbers', () => {
    expect(csvCell(null)).toBe('');
    expect(csvCell(42)).toBe('42');
    expect(csvCell('plain')).toBe('plain');
  });
});

describe('toCsv', () => {
  it('writes a header and one row per event, with the reviewer email when known', () => {
    const csv = toCsv(
      [
        makeEvent({ score: 80, queueState: 'approved', reviewedBy: 'u1', reviewedAt: new Date('2026-11-14T22:00:00Z') }),
        makeEvent({ sourceUrl: null, tool: 'exec', payload: '=cmd|calc' }),
      ],
      new Map([['u1', 'alex@example.com']]),
    );
    const [header, first, second] = csv.split('\n');
    expect(header.split(',')).toHaveLength(16);
    expect(first).toContain('alex@example.com');
    expect(first).toContain('2026-11-14T22:00:00.000Z');
    expect(second).toContain('exec arguments');
    expect(second.endsWith("'=cmd|calc")).toBe(true);
  });
});
