'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import {
  buildBulkUndoPatches,
  mapLimited,
  type BulkChange,
  type BulkStep,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import type { SavedItem } from '@/features/work-items/item-changes';
import { useItemChanges } from '@/features/work-items/use-item-changes';
import { toastWhile } from '@/lib/toast-while';

/** Saves at the same time. Enough to be quick, few enough for ADO's rate limits. */
const AT_ONCE = 3;
/** Longer than usual: there is more to check before deciding to undo. */
const UNDO_TIME = 10_000;

export interface BulkFailure {
  item: WorkItem;
  reason: string;
}

const items = (count: number) => `${count} item${count === 1 ? '' : 's'}`;

/** Saves one change on several items, each against the version on screen. */
export function useBulkChange(project: string) {
  const { api } = useConnection();
  const changes = useItemChanges(project);
  /** How many are finished, or null while not saving. */
  const [progress, setProgress] = useState<number | null>(null);

  async function undo(saved: SavedItem[], kind: BulkChange['kind']) {
    if (!api) return;
    const undone = await mapLimited(saved, AT_ONCE, ({ before, after }) =>
      api
        .updateWorkItemFrom({
          base: after,
          project,
          operations: buildBulkUndoPatches(before, kind),
        })
        .then(
          ({ data }): SavedItem => ({ before: after, after: data }),
          () => null,
        ),
    );
    changes.saved(
      kind === 'state' ? 'state' : 'details',
      undone.filter((item) => item !== null),
    );
    const failed = saved.filter((_, index) => !undone[index]);
    if (failed.length > 0)
      toast.error(
        `Could not undo ${failed.map(({ before }) => `#${before.id}`).join(', ')}. Check there.`,
      );
    else toast.success(`${items(saved.length)} changed back`);
  }

  async function save(
    steps: readonly BulkStep[],
    kind: BulkChange['kind'],
    /** What happened, after the count: "moved to Closed". */
    outcome: string,
  ): Promise<{ savedIds: number[]; failures: BulkFailure[] }> {
    if (!api || progress !== null) return { savedIds: [], failures: [] };
    setProgress(0);
    const saved: SavedItem[] = [];
    const failures: BulkFailure[] = [];
    await mapLimited(steps, AT_ONCE, async ({ item, operations }) => {
      try {
        const { data } = await api.updateWorkItemFrom({
          base: item,
          project,
          operations,
        });
        saved.push({ before: item, after: data });
      } catch (error) {
        failures.push({
          item,
          reason: error instanceof Error ? error.message : 'Could not save this item.',
        });
      }
      setProgress((count) => (count ?? 0) + 1);
    });
    changes.saved(kind === 'state' ? 'state' : 'details', saved);
    setProgress(null);
    if (saved.length > 0)
      toast.success(`${items(saved.length)} ${outcome}`, {
        duration: UNDO_TIME,
        action: {
          label: 'Undo',
          onClick: () => void toastWhile('Undoing…', undo(saved, kind)),
        },
      });
    return { savedIds: saved.map(({ before }) => before.id!), failures };
  }

  return { progress, save };
}
