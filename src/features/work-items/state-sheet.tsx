'use client';

import { Check, Loader2 } from 'lucide-react';

import { buildWorkItemStateLookup, fieldString, workItemStateInfo } from '@core/domain';
import type { WorkItem } from '@core/types';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { ActionSheet } from '@/features/work-items/action-sheet';
import { useTypeStates } from '@/features/work-items/use-type-states';
import { useWorkItemUpdate } from '@/features/work-items/use-work-item-update';
import { StateDot } from '@/features/work-items/state-dot';
import { cn } from '@/lib/utils';

/** Pick a state. Workflows differ, so this lists them instead of guessing the next one. */
export function StateSheet({
  item,
  project,
  onUpdated,
  onClose,
}: {
  item: WorkItem;
  project: string;
  onUpdated: () => Promise<void>;
  onClose: () => void;
}) {
  const type = fieldString(item, 'System.WorkItemType');
  const current = fieldString(item, 'System.State');
  const statesQuery = useTypeStates(project, type);
  const states = statesQuery.data?.data ?? [];
  const lookup = buildWorkItemStateLookup([{ name: type, states }]);
  const { pending, changeState } = useWorkItemUpdate({
    item,
    project,
    states,
    onUpdated,
  });

  return (
    <ActionSheet
      title="Move to"
      subject={fieldString(item, 'System.Title')}
      onClose={onClose}
    >
      {statesQuery.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-control-lg rounded-lg" />
          <Skeleton className="h-control-lg rounded-lg" />
          <Skeleton className="h-control-lg rounded-lg" />
        </div>
      ) : statesQuery.isError ? (
        <ErrorState
          title="Could not load the states"
          error={statesQuery.error}
          onRetry={() => void statesQuery.refetch()}
          retrying={statesQuery.isFetching}
        />
      ) : (
        <ul className="space-y-1">
          {states
            // "Removed" takes an item off every board, so it isn't a quick action.
            .filter((state) => state.category !== 'Removed')
            .map(({ name }) => {
              const info = workItemStateInfo(
                {
                  fields: { 'System.WorkItemType': type, 'System.State': name },
                },
                lookup,
              );
              const selected = name === current;
              return (
                <li key={name}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    disabled={pending != null}
                    onClick={() => {
                      if (selected) onClose();
                      else
                        void changeState(name).then((saved) => {
                          if (saved) onClose();
                        });
                    }}
                    className={cn(
                      'flex min-h-control-lg w-full items-center gap-3 rounded-lg px-4 text-left text-item transition-colors disabled:opacity-60',
                      selected ? 'bg-accent' : 'hover:bg-muted',
                    )}
                  >
                    <StateDot category={info.category} className="size-5" />
                    <span className="min-w-0 flex-1 break-words">{name}</span>
                    {pending === `state:${name}` ? (
                      <Loader2 className="size-5 animate-spin" aria-hidden />
                    ) : selected ? (
                      <Check className="size-5 text-action" aria-hidden />
                    ) : null}
                  </button>
                </li>
              );
            })}
        </ul>
      )}
    </ActionSheet>
  );
}
