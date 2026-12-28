import type { ReactNode } from 'react';

import type { WorkItemStateCategory } from '@core/domain';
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

/** Each state has its own shape, so its colour is never the only sign. */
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
      {DISC}
      <path d="M9.3 8v8M14.7 8v8" stroke="var(--warning-foreground)" />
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

/** How far along an item is, at a glance: empty, half, paused, ticked. Always next to the state's name. */
export function StateDot({
  category,
  className,
}: {
  category: WorkItemStateCategory;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('size-4 shrink-0', TEXT_CLASS[category], className)}
    >
      {SHAPES[category]}
    </svg>
  );
}
