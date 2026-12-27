'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';

import {
  fieldNumber,
  fieldString,
  identityDisplayName,
  type WorkItemStateLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon, CommentIcon } from '@/components/icons';
import { ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LogTimeForm } from '@/features/work-items/log-time-form';
import { Nudge } from '@/features/work-items/nudge';
import { useTypeStates } from '@/features/work-items/use-type-states';
import {
  hasHourFields,
  useWorkItemUpdate,
} from '@/features/work-items/use-work-item-update';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/**
 * The task chosen on the map: its title, and one tap to move it. The map stays
 * usable behind it, so the next block is one tap away too.
 */
export function MapPanel({
  item,
  project,
  stateLookup,
  showOwner,
  mine,
  onUpdated,
  onOpen,
  onComment,
  onClose,
}: {
  item: WorkItem;
  project: string;
  stateLookup?: WorkItemStateLookup;
  showOwner: boolean;
  mine: boolean;
  onUpdated: () => Promise<void>;
  onOpen: () => void;
  onComment: () => void;
  onClose: () => void;
}) {
  const [logging, setLogging] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const statesRef = useRef<HTMLDivElement>(null);
  const type = fieldString(item, 'System.WorkItemType');
  const current = fieldString(item, 'System.State');
  const left = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
  const statesQuery = useTypeStates(project, type);
  const states = statesQuery.data?.data ?? [];
  const { pending, changeState } = useWorkItemUpdate({
    item,
    project,
    states,
    onUpdated,
  });

  // Reads the title out, and puts the keyboard next to what can be done.
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);

  const facts = [
    `${type} ${item.id}`,
    showOwner
      ? identityDisplayName(item.fields?.['System.AssignedTo']) || 'Unassigned'
      : '',
    left == null ? '' : `${formatHours(left)} h left`,
  ];

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Chosen task"
      tabIndex={-1}
      // The phone tab bar hides while this is on the page.
      data-selection-bar
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
      className="fixed inset-x-0 bottom-0 z-40 max-h-[75dvh] animate-in space-y-3 overflow-y-auto rounded-t-[1.625rem] bg-card px-4 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-6px_28px_rgb(0_0_0/0.18)] duration-(--duration-moderate) outline-none slide-in-from-bottom-4 md:right-6 md:bottom-6 md:left-auto md:w-104 md:rounded-[1.625rem] md:pb-4"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 dir="auto" className="line-clamp-4 text-heading break-words">
            {fieldString(item, 'System.Title') || 'Untitled'}
          </h2>
          <p className="text-meta text-muted-foreground">
            {facts.filter(Boolean).join(', ')}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close"
          onClick={onClose}
          className="-me-2 -mt-1.5 size-11 shrink-0"
        >
          <X className="size-5" />
        </Button>
      </div>

      {logging ? (
        <LogTimeForm
          item={item}
          project={project}
          onUpdated={onUpdated}
          onSaved={() => setLogging(false)}
        />
      ) : (
        <>
          {mine ? (
            <Nudge
              item={item}
              stateLookup={stateLookup}
              onMove={() => statesRef.current?.querySelector('button')?.focus()}
              onLogTime={() => setLogging(true)}
              onComment={onComment}
            />
          ) : null}
          {statesQuery.isLoading ? (
            <Skeleton className="h-11 rounded-full" />
          ) : statesQuery.isError ? (
            <ErrorState
              title="Could not load the states"
              error={statesQuery.error}
              onRetry={() => void statesQuery.refetch()}
              retrying={statesQuery.isFetching}
            />
          ) : (
            <div
              ref={statesRef}
              role="group"
              aria-label="Move to"
              className="flex flex-wrap gap-0.5 rounded-[1.625rem] bg-secondary p-0.5"
            >
              {states
                // "Removed" takes an item off every board, so it isn't a quick action.
                .filter((state) => state.category !== 'Removed')
                .map(({ name }) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={name === current}
                    disabled={pending != null}
                    onClick={() => void changeState(name)}
                    className={cn(
                      'flex h-11 max-w-full flex-auto items-center justify-center gap-1.5 rounded-full px-3 text-label transition-colors focus-visible:rounded-full',
                      name === current
                        ? 'bg-story text-story-foreground'
                        : 'hover:bg-card',
                    )}
                  >
                    {pending === `state:${name}` ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : null}
                    <span className="truncate">{name}</span>
                  </button>
                ))}
            </div>
          )}
          <div className="flex gap-2">
            {hasHourFields(item) ? (
              <Button
                type="button"
                className="h-12 flex-1 [--icon-cut:var(--primary)]"
                onClick={() => setLogging(true)}
              >
                <ClockIcon className="size-5" />
                Log time
              </Button>
            ) : (
              <Button
                type="button"
                className="h-12 flex-1 [--icon-cut:var(--primary)]"
                onClick={onComment}
              >
                <CommentIcon className="size-5" />
                Comment
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              className="h-12 flex-1 bg-accent text-action hover:bg-accent/80"
              onClick={onOpen}
            >
              Open
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
