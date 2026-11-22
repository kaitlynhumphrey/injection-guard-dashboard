import type { ScanEvent, Signal } from '../events/types';

/** A clean, allowed web_fetch with no signals. Override only what a test cares about. */
export function makeEvent(overrides: Partial<ScanEvent> = {}): ScanEvent {
  return {
    id: 'ev-1',
    at: new Date('2026-11-14T10:00:00'),
    outcome: 'allowed',
    hook: 'before_tool_call',
    tool: 'web_fetch',
    toolCallId: null,
    sourceUrl: 'https://example.com/page',
    sourceLabel: 'example.com/page',
    payload: 'hello',
    agent: 'main',
    ruleId: null,
    ruleCategory: null,
    ruleDescription: null,
    score: 0,
    signals: [],
    resolution: null,
    resolvedAt: null,
    queueState: null,
    reviewedBy: null,
    reviewedAt: null,
    wokenAt: null,
    consumedAt: null,
    ...overrides,
  };
}

export function makeSignal(overrides: Partial<Signal> = {}): Signal {
  return {
    id: 'IO-01',
    points: 45,
    kind: 'rule',
    category: 'instruction_override',
    origin: 'raw',
    description: '"ignore ... instructions" phrasing',
    ...overrides,
  };
}
