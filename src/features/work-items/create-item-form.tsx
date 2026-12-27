'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import { findCurrentIterationPath } from '@core/domain';
import { useConnection } from '@/components/providers';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { WorkItemCreateDialog } from '@/features/work-items/work-item-create-dialog';
import { useOpenItem } from '@/hooks';
import { afterClosing } from '@/lib/back-stack';

/** The create form, on whichever screen is showing. The new item opens there if it can. */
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
  const router = useRouter();
  const pathname = usePathname();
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
        // Settings has the tab bar too, but nowhere to show an item.
        if (pathname.startsWith('/settings'))
          afterClosing(() => router.push(`/my-work?item=${item.id}`));
        else openItem.open(item.id);
      }}
    />
  );
}
