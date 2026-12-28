import type { ReactNode } from 'react';

import { BoardIcon, ProgressIcon } from '@/components/icons';
import { AppBarActions } from '@/components/layout/app-bar-actions';
import { ViewTabs, type ViewTab } from '@/components/shared/view-tabs';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { TEAM_OVERVIEW } from '@/features/sprint/sprint-scope-storage';
import { cn } from '@/lib/utils';

export type SprintViewName = 'board' | 'progress';

const VIEWS: ViewTab<SprintViewName>[] = [
  { id: 'board', label: 'Board', Icon: BoardIcon, color: 'icon-sprint' },
  { id: 'progress', label: 'Progress', Icon: ProgressIcon, color: 'icon-sprint' },
];

/** One tap between me and the whole team. */
function EveryoneButton({ scope }: { scope: SprintScope }) {
  const { isMemberView, myKey } = scope;
  if (!myKey && !isMemberView) return null;
  return (
    <button
      type="button"
      aria-pressed={!isMemberView}
      onClick={() => scope.changeMember(isMemberView ? TEAM_OVERVIEW : myKey)}
      className={cn(
        'app-bar-text h-control rounded-full px-3.5 text-label transition-colors focus-visible:rounded-full',
        isMemberView ? 'bg-card hover:bg-muted' : 'bg-story text-story-foreground',
      )}
    >
      Everyone
    </button>
  );
}

/** Board or numbers, and whose. Phones have the team and Everyone in the app bar. */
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
  return (
    <>
      <AppBarActions>
        <div className="flex items-center gap-1.5">
          {children}
          <EveryoneButton scope={scope} />
        </div>
      </AppBarActions>
      <div className="flex flex-wrap items-center gap-2">
        <ViewTabs label="View" tabs={VIEWS} value={view} onChange={onChange} />
        <div className="ms-auto flex min-w-0 items-center gap-2 max-md:hidden">
          {children}
          <EveryoneButton scope={scope} />
        </div>
      </div>
    </>
  );
}
