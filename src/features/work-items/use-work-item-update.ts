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
  type NewOfflineChange,
} from '@core/domain';
import {
  WorkItemConflictError,
  type JsonPatchOperation,
  type WorkItem,
  type WorkItemStateColor,
} from '@core/types';
import { useConnection } from '@/components/providers';
import {
  gotNoAnswer,
  saveAttempt,
  useOfflineQueue,
} from '@/features/offline/use-offline-queue';
import { toastWaiting } from '@/features/offline/toast-waiting';
import { toastWhile } from '@/lib/toast-while';
import { useItemChanges } from '@/features/work-items/use-item-changes';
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
 * Without a connection they join the queue and are sent later.
 */
export function useWorkItemUpdate({
  item,
  project,
  states,
}: {
  item: WorkItem;
  project: string;
  /** The type's states, for the "mark as done" follow-up. */
  states: WorkItemStateColor[];
}) {
  const { api } = useConnection();
  const queue = useOfflineQueue();
  const changes = useItemChanges(project);
  const [pending, setPending] = useState<string | null>(null);
  const id = item.id;

  async function sendLater(change: NewOfflineChange): Promise<boolean> {
    const added = await queue.add(change);
    if (added == null) return false;
    toastWaiting(added);
    return true;
  }

  /**
   * Returns the saved item. Follow-ups such as Undo start from that one. With
   * `change`, a save that gets no answer is looked for and sent later.
   */
  async function patch(
    key: 'log' | `state:${string}`,
    operations: JsonPatchOperation[],
    base: WorkItem = item,
    change?: NewOfflineChange,
  ): Promise<WorkItem | 'waiting' | null> {
    if (!api || id == null) return null;
    setPending(key);
    try {
      const saved = await api.updateWorkItemFrom({ base, project, operations });
      changes.saved(key === 'log' ? 'hours' : 'state', [
        { before: base, after: saved.data },
      ]);
      return saved.data;
    } catch (error) {
      if (error instanceof WorkItemConflictError) {
        await changes.conflict(id);
        toast.error(error.message, {
          description: 'Nothing was saved. Check the latest values and try again.',
        });
        return null;
      }
      if (change && queue.canQueue && gotNoAnswer(error)) {
        const tried = { ...change, attempts: [saveAttempt(base, operations)] };
        if (await sendLater(tried as NewOfflineChange)) return 'waiting';
      }
      toast.error(error instanceof Error ? error.message : 'Could not update work item');
      return null;
    } finally {
      setPending(null);
    }
  }

  /** The message with Undo closes on a tap, so another one shows the save. */
  async function undo(
    key: 'log' | `state:${string}`,
    operations: JsonPatchOperation[],
    saved: WorkItem,
    done: string,
    onUndone?: () => void,
  ) {
    if (!(await toastWhile('Undoing…', patch(key, operations, saved)))) return;
    toast.success(done);
    onUndone?.();
  }

  async function changeState(next: string, base: WorkItem = item): Promise<boolean> {
    const previous = fieldString(base, 'System.State');
    if (next === previous || id == null) return true;
    const change: NewOfflineChange = {
      kind: 'state',
      project,
      itemId: id,
      itemTitle: fieldString(item, 'System.Title'),
      from: previous,
      to: next,
      attempts: [],
    };
    if (queue.mustQueue(id)) return sendLater(change);
    const saved = await patch(
      `state:${next}`,
      [{ op: 'add', path: '/fields/System.State', value: next }],
      base,
      change,
    );
    if (!saved || saved === 'waiting') return saved === 'waiting';
    toast.success(`#${id} moved to ${next}`, {
      action: {
        label: 'Undo',
        onClick: () =>
          void undo(
            `state:${previous}`,
            [{ op: 'add', path: '/fields/System.State', value: previous }],
            saved,
            `#${id} is back to ${previous}`,
          ),
      },
    });
    return true;
  }

  async function logWork(
    plan: LogWorkPlan,
    amount: number,
    onUndone?: () => void,
  ): Promise<boolean> {
    const before = item;
    if (id == null) return false;
    const change: NewOfflineChange = {
      kind: 'hours',
      project,
      itemId: id,
      itemTitle: fieldString(item, 'System.Title'),
      hours: amount,
      // More than zero only when the person said how much is still left.
      ...(plan.clearsRemaining && plan.remaining > 0
        ? {
            left: plan.remaining,
            leftSeen: fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork'),
          }
        : {}),
      attempts: [],
    };
    if (queue.mustQueue(id)) return sendLater(change);
    const saved = await patch('log', plan.operations, item, change);
    if (!saved || saved === 'waiting') return saved === 'waiting';
    const lookup = buildWorkItemStateLookup([
      { name: fieldString(item, 'System.WorkItemType'), states },
    ]);
    const doneState = states.find((state) => state.category === 'Completed')?.name;
    const undoLog = {
      label: 'Undo',
      onClick: () =>
        void undo(
          'log',
          buildUndoLogPatches(before, saved),
          saved,
          'Logged hours removed',
          onUndone,
        ),
    };
    // Nothing left on open work: closing it is usually the next tap.
    const offerDone =
      plan.remaining === 0 &&
      doneState != null &&
      workItemStateCategory(saved, lookup) !== 'completed';
    toast.success(
      `Logged ${formatHours(amount)}h on #${id} · ${
        plan.over > 0 && plan.remaining === 0
          ? `${formatHours(plan.over)}h over`
          : `${formatHours(plan.remaining)}h remaining`
      }`,
      offerDone
        ? {
            action: {
              label: `Mark as ${doneState}`,
              onClick: () =>
                void toastWhile(`Moving to ${doneState}…`, changeState(doneState, saved)),
            },
            cancel: undoLog,
          }
        : { action: undoLog },
    );
    return true;
  }

  return { pending, patch, changeState, logWork };
}
