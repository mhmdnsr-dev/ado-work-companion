'use client';

import { Plus } from 'lucide-react';
import { toast } from 'sonner';

import { findCurrentIterationPath } from '@core/domain';
import { Button } from '@/components/ui/button';
import type { useProjectOptions } from '@/features/work-items/use-project-options';
import { WorkItemCreateDialog } from '@/features/work-items/work-item-create-dialog';

/** The phone's floating button and the create form. Desktop headers open it too. */
export function NewWorkItem({
  project,
  options,
  open,
  onOpenChange,
  onCreated,
}: {
  project: string;
  options: ReturnType<typeof useProjectOptions>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (id: number | undefined) => void;
}) {
  return (
    <>
      <WorkItemCreateDialog
        open={open}
        onOpenChange={onOpenChange}
        project={project}
        people={options.people}
        iterations={options.iterationOptions}
        workItemTypes={options.workItemTypes.map((type) => type.name)}
        defaultIterationPath={findCurrentIterationPath(options.iterations)}
        onCreated={(item) => {
          if (item.id) toast.success(`Created #${item.id}`);
          onCreated(item.id);
        }}
      />
      <Button
        type="button"
        size="icon"
        className="above-tab-bar fixed right-4 z-30 size-14 shadow-lg md:hidden"
        onClick={() => onOpenChange(true)}
        aria-label="New work item"
      >
        <Plus className="size-6" />
      </Button>
    </>
  );
}
