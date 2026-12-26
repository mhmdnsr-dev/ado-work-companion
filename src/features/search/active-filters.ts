import type { WorkItemFiltersState } from '@core/domain';
import type { ActiveFilterChip } from '@/features/work-items/work-item-filter-chips';
import type { WorkItemFiltersPatch } from '@/features/work-items/work-item-filters-sheet';

interface Option {
  value: string;
  label: string;
}

/** A removable chip for every filter that isn't at its default. */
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
}): ActiveFilterChip[] {
  const { typeFilter, stateFilter, teamId, sprintPath, assignedTo, displayMode } =
    filters;
  const labelOf = (list: { value: string; label: string }[], value: string) =>
    list.find((option) => option.value === value)?.label ?? value;

  const candidates: (ActiveFilterChip | false)[] = [
    typeFilter !== 'all' && {
      key: 'type',
      label: `Type: ${typeFilter}`,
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
      onRemove: () => patchFilters({ sprintPath: '' }),
    },
    assignedTo !== '' && {
      key: 'assignee',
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
  return candidates.filter((chip): chip is ActiveFilterChip => chip !== false);
}
