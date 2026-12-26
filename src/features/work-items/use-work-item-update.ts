'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import {
  buildUndoLogPatches,
  buildWorkItemStateLookup,
  fieldNumber,
  fieldString,
  workItemStateCategory,
  type LogWorkPlan,
} from '@core/domain';
import {
  WorkItemConflictError,
  type JsonPatchOperation,
  type WorkItem,
  type WorkItemStateColor,
} from '@core/types';
import { useConnection } from '@/components/providers';
import { formatHours } from '@/features/work-items/work-item-visuals';

/** Whether logging time makes sense: always for tasks and bugs, else if ADO sent hours. */
export function hasHourFields(item: WorkItem): boolean {
  const type = fieldString(item, 'System.WorkItemType').toLowerCase();
  return (
    type === 'task' ||
    type === 'bug' ||
    fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork') != null ||
    fieldNumber(item, 'Microsoft.VSTS.Scheduling.CompletedWork') != null
  );
}

/**
 * The daily saves, with their toasts: change state and log time, both with
 * Undo. Each saves against the version on screen, never over a newer one.
 */
export function useWorkItemUpdate({
  item,
  project,
  states,
  onUpdated,
}: {
  item: WorkItem;
  project: string;
  /** The type's states, for the "mark as done" follow-up. */
  states: WorkItemStateColor[];
  /** Refreshes whatever shows the item. */
  onUpdated: () => Promise<void>;
}) {
  const { api } = useConnection();
  const [pending, setPending] = useState<string | null>(null);
  const id = item.id;

  /** Returns the saved item. Follow-ups such as Undo start from that one. */
  async function patch(
    key: string,
    operations: JsonPatchOperation[],
    base: WorkItem = item,
  ): Promise<WorkItem | null> {
    if (!api || id == null) return null;
    setPending(key);
    try {
      const saved = await api.updateWorkItemFrom({ base, project, operations });
      await onUpdated();
      return saved.data;
    } catch (error) {
      if (error instanceof WorkItemConflictError) {
        await onUpdated();
        toast.error(error.message, {
          description: 'Nothing was saved. Check the latest values and try again.',
        });
        return null;
      }
      toast.error(error instanceof Error ? error.message : 'Could not update work item');
      return null;
    } finally {
      setPending(null);
    }
  }

  async function changeState(next: string, base: WorkItem = item): Promise<boolean> {
    const previous = fieldString(base, 'System.State');
    if (next === previous) return true;
    const saved = await patch(
      `state:${next}`,
      [{ op: 'add', path: '/fields/System.State', value: next }],
      base,
    );
    if (!saved) return false;
    toast.success(`#${id} moved to ${next}`, {
      action: {
        label: 'Undo',
        onClick: () =>
          void patch(
            `state:${previous}`,
            [{ op: 'add', path: '/fields/System.State', value: previous }],
            saved,
          ),
      },
    });
    return true;
  }

  async function logWork(plan: LogWorkPlan, amount: number): Promise<boolean> {
    const before = item;
    const saved = await patch('log', plan.operations);
    if (!saved) return false;
    const lookup = buildWorkItemStateLookup([
      { name: fieldString(item, 'System.WorkItemType'), states },
    ]);
    const doneState = states.find((state) => state.category === 'Completed')?.name;
    const undo = {
      label: 'Undo',
      onClick: () => void patch('log', buildUndoLogPatches(before), saved),
    };
    // Nothing left on open work: closing it is usually the next tap.
    const offerDone =
      plan.remaining === 0 &&
      doneState != null &&
      workItemStateCategory(saved, lookup) !== 'completed';
    toast.success(
      `Logged ${formatHours(amount)}h on #${id} · ${formatHours(plan.remaining)}h remaining`,
      offerDone
        ? {
            action: {
              label: `Mark as ${doneState}`,
              onClick: () => void changeState(doneState, saved),
            },
            cancel: undo,
          }
        : { action: undo },
    );
    return true;
  }

  return { pending, patch, changeState, logWork };
}
