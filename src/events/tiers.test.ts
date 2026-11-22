import { describe, expect, it } from 'vitest';
import { tierOf, tierStyle, TIERS } from './tiers';

describe('tierOf', () => {
  it('uses the plugin thresholds 30 / 70 / 90', () => {
    expect([0, 29, 30, 69, 70, 89, 90, 100].map((s) => tierOf(s).key)).toEqual([
      'clean', 'clean', 'ask', 'ask', 'critical', 'critical', 'blocked', 'blocked',
    ]);
  });
});

describe('tierStyle', () => {
  it('uses the tier text, fill and border colours', () => {
    expect(tierStyle(TIERS.ask)).toEqual({ color: TIERS.ask.fg, background: TIERS.ask.bg, borderColor: TIERS.ask.bd });
  });
});
