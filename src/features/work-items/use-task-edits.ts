'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { WorkItemConflictError, type WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { useItemChanges } from '@/features/work-items/use-item-changes';
import { useWorkItemForm } from '@/features/work-items/use-work-item-form';

/** Saves, deletes, and reloads one work item, keeping typed text on a conflict. */
export function useTaskEdits({
  item,
  project,
  onDeleted,
}: {
  item: WorkItem;
  project: string;
  onDeleted: () => void;
}) {
  const { api, settings } = useConnection();
  const organization = settings.organization;
  const changes = useItemChanges(project);
  const [busy, setBusy] = useState(false);
  const form = useWorkItemForm(item, organization);
  const id = item.id!;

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
      const saved = await api.updateWorkItemFrom({
        base: form.base,
        project,
        operations,
      });
      changes.saved('details', [{ before: form.base, after: saved.data }]);
      // The answer doesn't name the links, so those are read again.
      if (operations.some(({ path }) => path.startsWith('/relations')))
        void changes.reread(id, 'links');
      form.discard();
      toast.success(`Saved #${id}`);
    } catch (error) {
      if (error instanceof WorkItemConflictError) {
        const latest = await api.getWorkItem({ id, project }).catch(() => null);
        if (latest) form.rebase(latest.data);
        await changes.conflict(id);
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
      changes.listed('deleted', [id]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the item');
      setBusy(false);
    }
  }

  return { form, busy, saveDetails, deleteItem };
}
