import type { CSSProperties, ReactNode } from 'react';

import { stateKind, type StateKind, type WorkItemStateCategory } from '@core/domain';
import { cn } from '@/lib/utils';

export const STATE_DOT_CLASS: Record<WorkItemStateCategory, string> = {
  proposed: 'bg-state-proposed',
  inProgress: 'bg-state-in-progress',
  resolved: 'bg-state-resolved',
  completed: 'bg-state-completed',
  removed: 'bg-state-removed',
};

const TEXT_CLASS: Record<WorkItemStateCategory, string> = {
  proposed: 'text-state-proposed',
  inProgress: 'text-state-in-progress',
  resolved: 'text-state-resolved',
  completed: 'text-state-completed',
  removed: 'text-state-removed',
};

const DISC = <circle cx="12" cy="12" r="10.2" fill="currentColor" stroke="none" />;
const RING = <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={3.4} />;

/** Each category has its own shape, so its colour is never the only sign. */
const SHAPES: Record<WorkItemStateCategory, ReactNode> = {
  proposed: RING,
  inProgress: (
    <>
      {RING}
      <path d="M12 6a6 6 0 0 1 0 12z" fill="currentColor" stroke="none" />
    </>
  ),
  resolved: (
    <>
      <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth={2.4} />
      <path d="M8.2 12.3l2.7 2.7 5-5.4" stroke="currentColor" strokeWidth={2.6} />
    </>
  ),
  completed: (
    <>
      {DISC}
      <path d="M7.5 12.4l3.1 3.1 5.9-6.2" stroke="var(--card)" />
    </>
  ),
  removed: (
    <>
      {DISC}
      <path d="M8 12h8" stroke="var(--card)" />
    </>
  ),
};

/** Signs for a team's own states, cut out of a disc in their category's colour. */
const SIGNS: Record<Exclude<StateKind, 'resolved'>, ReactNode> = {
  analysis: (
    <g strokeWidth={2.2}>
      <circle cx="11" cy="11" r="3.6" />
      <path d="M13.8 13.8l3 3" />
    </g>
  ),
  design: (
    <path d="M7.6 16.4l.7-3 6-6 2.3 2.3-6 6z" fill="var(--sign)" strokeWidth={1.2} />
  ),
  ready: <path d="M10 8.2l6 3.8-6 3.8z" fill="var(--sign)" strokeWidth={1.8} />,
  test: (
    <g strokeWidth={2}>
      <path d="M10 6.5h4M10.7 7v3.8L7.6 16.6h8.8L13.3 10.8V7" />
    </g>
  ),
  review: (
    <>
      <path
        d="M5.8 12c1.6-2.6 3.7-4 6.2-4s4.6 1.4 6.2 4c-1.6 2.6-3.7 4-6.2 4s-4.6-1.4-6.2-4z"
        strokeWidth={1.8}
      />
      <circle cx="12" cy="12" r="1.7" fill="var(--sign)" stroke="none" />
    </>
  ),
  acceptance: (
    <g fill="var(--sign)" stroke="none">
      <circle cx="12" cy="8.8" r="2.8" />
      <path d="M6.8 17a5.2 4.4 0 0 1 10.4 0z" />
    </g>
  ),
  waiting: <path d="M12 7v5.2l3.2 2" strokeWidth={2.4} />,
  hold: <path d="M9.5 8.3v7.4M14.5 8.3v7.4" />,
  blocked: <path d="M12 7v5.500M12 16.600v.1" />,
  deployed: <path d="M12 16.8V7.6M8.2 11.2L12 7.4l3.8 3.8" strokeWidth={2.4} />,
  carried: <path d="M7.2 12h9.2M12.8 8.200l3.8 3.8-3.8 3.8" strokeWidth={2.4} />,
};

/**
 * How far along an item is, at a glance: empty, half, ringed tick, solid tick.
 * Its colour is always the category. With `state`, a team's own states get a
 * sign of their own. Always next to the state's name.
 */
export function StateDot({
  category,
  state = '',
  className,
}: {
  category: WorkItemStateCategory;
  /** Leave it out for a whole category, such as a board column. */
  state?: string;
  className?: string;
}) {
  const kind = stateKind(state, category);
  const sign = category === 'resolved' ? 'var(--warning-foreground)' : 'var(--card)';
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      data-kind={kind ?? undefined}
      className={cn('size-4 shrink-0', TEXT_CLASS[category], className)}
      style={{ '--sign': sign } as CSSProperties}
    >
      {kind === null ? (
        SHAPES[category]
      ) : kind === 'resolved' ? (
        SHAPES.resolved
      ) : (
        <>
          {DISC}
          <g stroke="var(--sign)">{SIGNS[kind]}</g>
        </>
      )}
    </svg>
  );
}
