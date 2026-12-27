'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { getWorkItemParentId } from '@core/domain';
import { useConnection } from '@/components/providers';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { OfflineLine } from '@/features/offline';
import { workItemQuery } from '@/features/work-items/item-queries';
import { TaskScreen } from '@/features/work-items/task-screen';
import { useSavedItems } from '@/features/work-items/use-saved-items';
import { useOpenItem } from '@/hooks';
import { useBackLayer } from '@/hooks/use-back-layer';
import { useProjectOptions } from '@/features/work-items/use-project-options';

function useWorkItem(id: number, project: string) {
  const { api, settings } = useConnection();
  const { organization } = settings;
  return useQuery(workItemQuery({ api, organization, project }, id));
}

/**
 * The work item in the URL (`?item=123`), full screen on phones and a side
 * sheet from `md`. `focus=comments` opens it ready to comment, `focus=story`
 * ready to comment on its User Story.
 */
export function WorkItemDetailSheet({
  open,
  onOpenChange,
  workItemId,
  project,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workItemId: number | null;
  project: string;
  /** Refreshes the list behind the sheet. */
  onChanged: () => void;
}) {
  const { settings } = useConnection();
  const organization = settings.organization;
  const { focus, open: openItem, canGoBack, back } = useOpenItem();
  const id = workItemId ?? 0;
  const [dirty, setDirty] = useState(false);
  /** What to do once the person agrees to drop their edits. */
  const [leaving, setLeaving] = useState<{ id: number; go: () => void } | null>(null);

  /** Close, back, Escape, a click outside and another item all ask before dropping edits. */
  function leave(go: () => void) {
    if (dirty) setLeaving({ id, go });
    else go();
  }
  const close = () => onOpenChange(false);
  const requestClose = () => leave(close);
  // Edits are a step of their own, so the phone's Back asks too.
  useBackLayer(open && dirty, () => leave(canGoBack ? back : close));

  const itemQuery = useWorkItem(open ? id : 0, project);
  const item = itemQuery.data?.data;
  const { markOpened } = useSavedItems();
  const loadedId = open ? item?.id : undefined;
  useEffect(() => {
    if (loadedId) markOpened(loadedId);
  }, [loadedId, markOpened]);

  const parentId = item ? getWorkItemParentId(item) : null;
  // A parent the token can't read simply isn't shown.
  const storyQuery = useWorkItem(parentId ?? 0, project);
  const { people, iterationOptions, stateLookup } = useProjectOptions({
    organization,
    project,
    loadPeople: open,
  });

  return (
    <Sheet inUrl open={open} onOpenChange={(next) => !next && requestClose()}>
      <SheetContent
        showCloseButton={false}
        className="inset-0 flex h-dvh max-h-dvh w-full max-w-none flex-col gap-0 overflow-hidden border-0 p-0 sm:max-w-none md:inset-y-0 md:right-0 md:left-auto md:max-w-xl"
      >
        {item && !(parentId && storyQuery.isLoading) ? (
          <TaskScreen
            // Not keyed by revision: typed text must survive a quick update.
            key={item.id}
            item={item}
            story={storyQuery.data?.data ?? null}
            project={project}
            people={people}
            iterations={iterationOptions}
            stateLookup={stateLookup}
            initialTarget={focus === 'story' ? 'story' : 'item'}
            focusComments={focus !== null}
            onChanged={onChanged}
            onOpenItem={(next) => leave(() => openItem(next))}
            onBack={canGoBack ? () => leave(back) : undefined}
            onClose={requestClose}
            onDeleted={() => {
              setDirty(false);
              close();
            }}
            onDirtyChange={setDirty}
          />
        ) : (
          <div className="safe-top flex flex-1 flex-col gap-4 p-4">
            <SheetTitle className="sr-only">Work item {id}</SheetTitle>
            <SheetDescription className="sr-only">
              {itemQuery.isError ? 'Could not load this work item.' : 'Loading…'}
            </SheetDescription>
            <OfflineLine />
            {itemQuery.isError ? (
              <ErrorState
                title="Could not load this work item"
                error={itemQuery.error}
                onRetry={() => void itemQuery.refetch()}
                retrying={itemQuery.isFetching}
              />
            ) : (
              <>
                <Skeleton className="h-11 rounded-full" />
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-44 rounded-xl" />
              </>
            )}
            <div className="flex gap-2">
              {canGoBack ? (
                <Button type="button" variant="outline" className="h-11" onClick={back}>
                  Back
                </Button>
              ) : null}
              <SheetClose asChild>
                <Button type="button" variant="outline" className="h-11">
                  Close
                </Button>
              </SheetClose>
            </div>
          </div>
        )}
        <ConfirmDialog
          // Jumping back several steps at once can leave the item without asking.
          open={leaving !== null && leaving.id === workItemId}
          onOpenChange={(next) => !next && setLeaving(null)}
          title="Discard your changes?"
          description="The details you edited are not saved yet."
          cancelLabel="Keep editing"
          confirmLabel="Discard"
          onConfirm={() => {
            setLeaving(null);
            setDirty(false);
            leaving?.go();
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
