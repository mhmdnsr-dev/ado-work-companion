'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import { WorkItemConflictError, type WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { useWorkItemForm } from '@/features/work-items/use-work-item-form';

/** Saves, deletes, and reloads one work item, keeping typed text on a conflict. */
export function useTaskEdits({
  item,
  project,
  onChanged,
  onDeleted,
}: {
  item: WorkItem;
  project: string;
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const { api, settings } = useConnection();
  const organization = settings.organization;
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const form = useWorkItemForm(item, organization);
  const id = item.id!;

  async function refresh() {
    await Promise.all(
      [
        adoQueryKeys.workItems.detail(organization, id),
        adoQueryKeys.workItems.revisions(organization, id),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
    onChanged();
  }

  async function saveDetails() {
    if (!api) return;
    if (!form.values.title.trim()) {
      toast.error('A title is required.');
      return;
    }
    if (form.links.linkedIds.length > 0 && !form.links.linkType) {
      toast.error('Choose a link type for the linked work items.');
      return;
    }
    const operations = form.operations();
    if (operations.length === 0) {
      form.discard();
      return;
    }
    setBusy(true);
    try {
      await api.updateWorkItemFrom({ base: form.base, project, operations });
      await refresh();
      form.discard();
      toast.success(`Saved #${id}`);
    } catch (error) {
      if (error instanceof WorkItemConflictError) {
        const latest = await api.getWorkItem({ id, project }).catch(() => null);
        if (latest) form.rebase(latest.data);
        await refresh();
        toast.error(error.message, {
          description:
            'Your edits are still here. Save again to replace the newer values, or discard yours.',
        });
        return;
      }
      toast.error(error instanceof Error ? error.message : 'Could not save changes');
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem() {
    if (!api) return;
    setBusy(true);
    try {
      await api.deleteWorkItem({ id, project, destroy: false });
      toast.success(`Moved #${id} to the recycle bin`);
      onDeleted();
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the item');
      setBusy(false);
    }
  }

  return { form, busy, refresh, saveDetails, deleteItem };
}
