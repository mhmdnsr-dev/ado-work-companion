'use client';

import { useState } from 'react';

import {
  buildWorkItemStateLookup,
  commonStates,
  fieldString,
  findCurrentIterationPath,
  identityUniqueName,
  workItemStateInfo,
  type BulkChange,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { filterOptions, SearchableList } from '@/components/shared/searchable-list';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { StateDot } from '@/features/work-items/state-dot';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { useStatesOfTypes } from '@/features/work-items/use-type-states';
import { useCurrentUser } from '@/hooks';

export interface BulkValue {
  value: string;
  label: string;
}

/** The new state, sprint, or person for the selected items. */
export function BulkValuePicker({
  kind,
  items,
  ...props
}: {
  kind: BulkChange['kind'];
  items: readonly WorkItem[];
  project: string;
  onPick: (value: BulkValue) => void;
}) {
  if (kind !== 'state') return <SearchedValues kind={kind} {...props} />;
  const types = new Set(items.map((item) => fieldString(item, 'System.WorkItemType')));
  return <StateValues types={[...types]} {...props} />;
}

function StateValues({
  types,
  project,
  onPick,
}: {
  types: string[];
  project: string;
  onPick: (value: BulkValue) => void;
}) {
  const queries = useStatesOfTypes(project, types);
  const failed = queries.find((query) => query.isError);
  if (failed)
    return (
      <ErrorState
        title="Could not load the states"
        error={failed.error}
        onRetry={() => queries.forEach((query) => query.isError && void query.refetch())}
        retrying={queries.some((query) => query.isFetching)}
      />
    );
  if (queries.some((query) => !query.data))
    return (
      <div role="status" className="space-y-2">
        <span className="sr-only">Loading the states…</span>
        <Skeleton className="h-control-lg rounded-lg" />
        <Skeleton className="h-control-lg rounded-lg" />
        <Skeleton className="h-control-lg rounded-lg" />
      </div>
    );

  const states = commonStates(queries.map((query) => query.data?.data ?? []));
  const type = types[0] ?? '';
  const lookup = buildWorkItemStateLookup([{ name: type, states }]);
  return (
    <>
      {types.length > 1 ? (
        <p className="mb-2 text-meta text-muted-foreground">
          {states.length > 0
            ? `Only the states that ${types.join(', ')} have in common.`
            : `${types.join(', ')} have no state in common. Select one type at a time.`}
        </p>
      ) : null}
      <ul className="space-y-1">
        {states.map(({ name }) => {
          const { category } = workItemStateInfo(
            { fields: { 'System.WorkItemType': type, 'System.State': name } },
            lookup,
          );
          return (
            <li key={name}>
              <button
                type="button"
                onClick={() => onPick({ value: name, label: name })}
                className="flex min-h-control-lg w-full items-center gap-3 rounded-lg px-4 text-left text-item transition-colors hover:bg-muted"
              >
                <StateDot category={category} state={name} className="size-5" />
                <span className="min-w-0 break-words">{name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function SearchedValues({
  kind,
  project,
  onPick,
}: {
  kind: 'sprint' | 'assignee';
  project: string;
  onPick: (value: BulkValue) => void;
}) {
  const { settings } = useConnection();
  const { currentUserAccount } = useCurrentUser();
  const [query, setQuery] = useState('');
  const { iterations, iterationOptions, iterationsLoading, people, peopleLoading } =
    useProjectOptions({
      organization: settings.organization,
      project,
      loadPeople: kind === 'assignee',
    });

  const first = <T,>(list: T[], isFirst: (entry: T) => boolean) => [
    ...list.filter(isFirst),
    ...list.filter((entry) => !isFirst(entry)),
  ];
  const current = findCurrentIterationPath(iterations);
  const mine = (person: (typeof people)[number]) =>
    identityUniqueName(person).toLowerCase() === currentUserAccount.toLowerCase();
  const options =
    kind === 'sprint'
      ? first(iterationOptions, ({ value }) => value === current).map((option) =>
          option.value === current
            ? { ...option, description: 'Current sprint' }
            : option,
        )
      : [
          ...first(people, mine).map((person) => ({
            value: identityUniqueName(person),
            label: person.displayName || person.uniqueName || 'User',
            description: mine(person) ? 'You' : person.uniqueName,
          })),
          { value: '', label: 'Unassigned', description: 'Nobody works on it' },
        ];

  return (
    <SearchableList
      label={kind === 'sprint' ? 'Sprints' : 'People'}
      query={query}
      onQueryChange={setQuery}
      searchPlaceholder={kind === 'sprint' ? 'Find a sprint' : 'Find a person'}
      emptyText={kind === 'sprint' ? 'No sprint matches' : 'Nobody else matches'}
      loading={kind === 'sprint' ? iterationsLoading : peopleLoading}
      options={filterOptions(options, query)}
      selected={[]}
      onPick={(value) => {
        const option = options.find((candidate) => candidate.value === value);
        if (option) onPick({ value, label: option.label });
      }}
    />
  );
}
