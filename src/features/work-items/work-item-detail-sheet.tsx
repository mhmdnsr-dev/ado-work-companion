'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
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
import { TaskScreen } from '@/features/work-items/task-screen';
import { useProjectOptions } from '@/features/work-items/use-project-options';

function useWorkItem(id: number, project: string) {
  const { api, settings } = useConnection();
  return useQuery({
    queryKey: adoQueryKeys.workItems.detail(settings.organization, id),
    enabled: Boolean(api && id),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.getWorkItem({ id, project, expand: 'Relations', signal });
    },
  });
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
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const focus = searchParams.get('focus');
  const id = workItemId ?? 0;
  const [dirty, setDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  /** Back, Escape, and clicks outside all ask before dropping edits. */
  function requestClose() {
    if (dirty) setConfirmDiscard(true);
    else onOpenChange(false);
  }

  const itemQuery = useWorkItem(open ? id : 0, project);
  const item = itemQuery.data?.data;
  const parentId = item ? getWorkItemParentId(item) : null;
  // A parent the token can't read simply isn't shown.
  const storyQuery = useWorkItem(parentId ?? 0, project);
  const { people, iterations } = useProjectOptions({
    organization,
    project,
    loadPeople: open,
  });

  function openItem(next: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('item', String(next));
    params.delete('focus');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !next && requestClose()}>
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
            iterations={iterations.map((iteration) => ({
              value: iteration.path || iteration.name,
              label: iteration.name,
              description: iteration.path,
            }))}
            initialTarget={focus === 'story' ? 'story' : 'item'}
            focusComments={focus !== null}
            onChanged={onChanged}
            onOpenItem={openItem}
            onClose={requestClose}
            onDeleted={() => onOpenChange(false)}
            onDirtyChange={setDirty}
          />
        ) : (
          <div className="safe-top flex flex-1 flex-col gap-4 p-4">
            <SheetTitle className="sr-only">Work item {id}</SheetTitle>
            <SheetDescription className="sr-only">
              {itemQuery.isError ? 'Could not load this work item.' : 'Loading…'}
            </SheetDescription>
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
            <SheetClose asChild>
              <Button type="button" variant="outline" className="h-11 self-start">
                Close
              </Button>
            </SheetClose>
          </div>
        )}
        <ConfirmDialog
          open={confirmDiscard}
          onOpenChange={setConfirmDiscard}
          title="Discard your changes?"
          description="The details you edited are not saved yet."
          cancelLabel="Keep editing"
          confirmLabel="Discard"
          onConfirm={() => {
            setConfirmDiscard(false);
            onOpenChange(false);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
