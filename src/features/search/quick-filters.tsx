import { CURRENT_SPRINT } from '@core/domain';
import type { WorkItemType } from '@core/types';
import { BugIcon, SprintIcon, WorkIcon } from '@/components/icons';
import { isBug, type QuickFilter } from '@/features/search/active-filters';
import type { WorkItemFiltersPatch } from '@/features/work-items/work-item-filters-sheet';
import { cn } from '@/lib/utils';

/** The filters people use most, one tap each. The rest are in the filters sheet. */
export function QuickFilters({
  active,
  types,
  hasSprint,
  patchFilters,
}: {
  active: QuickFilter[];
  /** The project's types. Empty until they're known. */
  types: readonly WorkItemType[];
  /** False when no sprint runs today. */
  hasSprint: boolean;
  patchFilters: (patch: WorkItemFiltersPatch) => void;
}) {
  const bug = types.find(({ name }) => isBug(name))?.name;
  const filters = [
    {
      id: 'mine',
      label: 'My items',
      Icon: WorkIcon,
      color: 'icon-work',
      shown: true,
      on: { assignedTo: '@Me' },
      off: { assignedTo: '' },
    },
    {
      id: 'bugs',
      label: 'Bugs',
      Icon: BugIcon,
      color: 'text-wit-bug',
      shown: types.length === 0 || bug !== undefined,
      on: { typeFilter: bug ?? 'Bug' },
      off: { typeFilter: 'all' },
    },
    {
      id: 'sprint',
      label: 'This sprint',
      Icon: SprintIcon,
      color: 'icon-sprint',
      shown: hasSprint,
      on: { sprintPath: CURRENT_SPRINT },
      off: { sprintPath: '' },
    },
  ] as const;

  return (
    <div role="group" aria-label="Quick filters" className="flex flex-wrap gap-1.5">
      {filters.map(({ id, label, Icon, color, shown, on, off }) => {
        const pressed = active.includes(id);
        // One that's on stays, so it can always be turned off.
        if (!shown && !pressed) return null;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={pressed}
            onClick={() => patchFilters(pressed ? off : on)}
            className={cn(
              'flex h-control items-center gap-1.5 rounded-full ps-2.5 pe-3 text-label transition-colors focus-visible:rounded-full',
              pressed
                ? 'bg-primary text-primary-foreground [--icon-cut:var(--primary)]'
                : 'bg-card hover:bg-muted',
            )}
          >
            <Icon className={cn('size-5 shrink-0', !pressed && color)} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
