import type { ReactNode } from 'react';

import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { TEAM_OVERVIEW } from '@/features/sprint/sprint-scope-storage';
import { cn } from '@/lib/utils';

export type SprintViewName = 'board' | 'progress';

const VIEWS: { id: SprintViewName; label: string }[] = [
  { id: 'board', label: 'Board' },
  { id: 'progress', label: 'Progress' },
];

/** Board or numbers, and one tap between me and everyone. */
export function SprintViewSwitch({
  view,
  onChange,
  scope,
  children,
}: {
  view: SprintViewName;
  onChange: (view: SprintViewName) => void;
  scope: SprintScope;
  /** The team and member button. */
  children: ReactNode;
}) {
  const { isMemberView, myKey } = scope;
  return (
    <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
      <div
        role="group"
        aria-label="View"
        className="me-auto flex flex-wrap rounded-bar bg-secondary p-0.5"
      >
        {VIEWS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => onChange(id)}
            className={cn(
              'h-control rounded-full px-4 text-label transition-colors focus-visible:rounded-full',
              view === id && 'bg-story text-story-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {children}
      {myKey || isMemberView ? (
        <button
          type="button"
          aria-pressed={!isMemberView}
          disabled={!myKey && !isMemberView}
          onClick={() => scope.changeMember(isMemberView ? TEAM_OVERVIEW : myKey)}
          className={cn(
            'h-control rounded-full px-4 text-label transition-colors focus-visible:rounded-full',
            isMemberView ? 'bg-card hover:bg-muted' : 'bg-story text-story-foreground',
          )}
        >
          Everyone
        </button>
      ) : null}
    </div>
  );
}
