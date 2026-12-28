import { CURRENT_SPRINT, type WorkItemFiltersState } from '@core/domain';
import type { ActiveFilterChip } from '@/features/work-items/work-item-filter-chips';
import type { WorkItemFiltersPatch } from '@/features/work-items/work-item-filters-sheet';

export type QuickFilter = 'mine' | 'bugs' | 'sprint';

export const isBug = (type: string) => type.trim().toLowerCase() === 'bug';

interface Option {
  value: string;
  label: string;
}

/** Every filter that isn't at its default. Those with a quick filter show as pressed there. */
export function activeFilterChips({
  filters,
  teamName,
  sprintOptions,
  assigneeOptions,
  patchFilters,
}: {
  filters: WorkItemFiltersState;
  teamName: string;
  sprintOptions: Option[];
  assigneeOptions: Option[];
  patchFilters: (patch: WorkItemFiltersPatch) => void;
}): (ActiveFilterChip & { quick?: QuickFilter })[] {
  const { typeFilter, stateFilter, teamId, sprintPath, assignedTo, displayMode } =
    filters;
  const labelOf = (list: { value: string; label: string }[], value: string) =>
    list.find((option) => option.value === value)?.label ?? value;

  const candidates: ((ActiveFilterChip & { quick?: QuickFilter }) | false)[] = [
    typeFilter !== 'all' && {
      key: 'type',
      label: `Type: ${typeFilter}`,
      quick: isBug(typeFilter) ? 'bugs' : undefined,
      onRemove: () => patchFilters({ typeFilter: 'all' }),
    },
    stateFilter !== 'open' && {
      key: 'state',
      label: stateFilter === 'closed' ? 'Status: Done / closed' : 'Status: All',
      onRemove: () => patchFilters({ stateFilter: 'open' }),
    },
    teamId !== '' && {
      key: 'team',
      label: `Team: ${teamName || teamId}`,
      onRemove: () => patchFilters({ teamId: '', sprintPath: '' }),
    },
    sprintPath !== '' && {
      key: 'sprint',
      label: `Sprint: ${labelOf(sprintOptions, sprintPath)}`,
      quick: sprintPath === CURRENT_SPRINT ? 'sprint' : undefined,
      onRemove: () => patchFilters({ sprintPath: '' }),
    },
    assignedTo !== '' && {
      key: 'assignee',
      quick: assignedTo === '@Me' ? 'mine' : undefined,
      label:
        assignedTo === '@Me'
          ? 'Assigned to me'
          : `Assigned: ${labelOf(assigneeOptions, assignedTo)}`,
      onRemove: () => patchFilters({ assignedTo: '' }),
    },
    // Otherwise children silently disappear from the tree and the count drops.
    displayMode === 'hierarchy' &&
      !filters.includeChildren && {
        key: 'children',
        label: 'Matching children only',
        onRemove: () => patchFilters({ includeChildren: true }),
      },
  ];
  return candidates.filter((chip) => chip !== false);
}
