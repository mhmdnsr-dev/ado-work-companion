'use client';

import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import { findCurrentIterationPath } from '@core/domain';
import { useConnection } from '@/components/providers';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { WorkItemCreateDialog } from '@/features/work-items/work-item-create-dialog';
import { useOpenItem } from '@/hooks';

/** The create form, on whichever screen is showing. The new item then opens there. */
export function CreateItemForm({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { settings } = useConnection();
  const project = settings.project?.trim() ?? '';
  const queryClient = useQueryClient();
  const openItem = useOpenItem();
  const options = useProjectOptions({
    organization: settings.organization,
    project,
    loadPeople: open,
  });

  return (
    <WorkItemCreateDialog
      open={open}
      onOpenChange={onOpenChange}
      project={project}
      people={options.people}
      iterations={options.iterationOptions}
      workItemTypes={options.workItemTypes.map((type) => type.name)}
      defaultIterationPath={findCurrentIterationPath(options.iterations)}
      onCreated={(item) => {
        void queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all });
        if (!item.id) return;
        toast.success(`Created #${item.id}`);
        openItem.open(item.id);
      }}
    />
  );
}
