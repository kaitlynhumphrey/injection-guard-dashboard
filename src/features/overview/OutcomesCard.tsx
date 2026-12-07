import { useMemo } from 'react';
import { TIERS } from '../../events/tiers';
import type { ScanEvent } from '../../events/types';
import { outcomeTree, type OutcomeNode, type Tone } from './outcomes';

const TONE_FILL: Record<Tone, string> = {
  ok: 'var(--chart-ok)',
  bad: 'var(--status-bad)',
  wait: 'var(--status-wait)',
  neutral: 'var(--chart-clean)',
  blocked: TIERS.blocked.bar,
};
const INDENT_PX = 16;

function flatten(nodes: OutcomeNode[], depth = 0): { node: OutcomeNode; depth: number }[] {
  return nodes.flatMap((node) => [{ node, depth }, ...flatten(node.children, depth + 1)]);
}

/** What happened to the flagged calls, as an indented list. Bars are shares of all flagged calls. */
export function OutcomesCard({ events }: { events: ScanEvent[] }) {
  const tree = useMemo(() => outcomeTree(events), [events]);
  const total = tree.reduce((n, t) => n + t.count, 0);

  return (
    <div className="card stack">
      <h2>Outcomes</h2>
      {total === 0 ? (
        <div className="empty empty--sm">No flagged calls in this range.</div>
      ) : (
        <ul className="bar-list">
          {flatten(tree).map(({ node, depth }) => (
            <li key={node.key} className={`bar-row${node.children.length ? ' bar-row--parent' : ''}`}>
              <span className="ellipsis" style={{ paddingLeft: depth * INDENT_PX }} title={node.label}>
                {node.label}
              </span>
              <span className="bar-row__track" aria-hidden>
                <span className="bar-row__stack" style={{ width: `${(node.count / total) * 100}%` }}>
                  <i style={{ background: TONE_FILL[node.tone] }} />
                </span>
              </span>
              <span className="bar-row__n">{node.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
