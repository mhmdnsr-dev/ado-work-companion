'use client';

import type { IdentityRef, WorkItem } from '@core/types';
import type { SearchableSelectOption } from '@/components/shared/searchable-select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            onCancel={() => onOpenChange(false)}
            onCreated={(item) => {
              onOpenChange(false);
              onCreated(item);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
