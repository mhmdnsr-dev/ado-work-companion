'use client';

import { useState } from 'react';
import { flushSync } from 'react-dom';

import type { IdentityRef, WorkItem } from '@core/types';
import type { SearchableSelectOption } from '@/components/shared/searchable-select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import {
  CreateWorkItemForm,
  type NewWorkItemDraft,
} from '@/features/work-items/work-item-create-form';

export type { NewWorkItemDraft };

export function WorkItemCreateDialog({
  open,
  onOpenChange,
  project,
  people,
  iterations,
  workItemTypes,
  defaultIterationPath,
  initial,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: string;
  people: IdentityRef[];
  iterations: SearchableSelectOption[];
  workItemTypes: string[];
  defaultIterationPath?: string;
  initial?: NewWorkItemDraft;
  onCreated: (item: WorkItem) => void;
}) {
  const [unsaved, setUnsaved] = useState(false);
  const { requestClose, question } = useDiscardGuard(unsaved, () => onOpenChange(false));
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}
    >
      <DialogContent className="h-[92dvh] grid-rows-[auto_1fr_auto] overflow-y-auto pb-0! sm:h-auto sm:max-w-lg sm:pb-6!">
        <DialogHeader>
          <DialogTitle>New work item</DialogTitle>
          <DialogDescription>In {project}</DialogDescription>
        </DialogHeader>

        {open ? (
          <CreateWorkItemForm
            key="create-form"
            project={project}
            people={people}
            iterations={iterations}
            workItemTypes={workItemTypes}
            defaultIterationPath={defaultIterationPath}
            initial={initial}
            onUnsaved={setUnsaved}
            onCancel={requestClose}
            onCreated={(item) => {
              // Closed for real before going to the new item: closing afterwards
              // steps back in the history, which would cancel it.
              flushSync(() => onOpenChange(false));
              onCreated(item);
            }}
          />
        ) : null}
        {question}
      </DialogContent>
    </Dialog>
  );
}
