'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { fieldString } from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { useMyWork } from '@/features/my-work/use-my-work';
import {
  commentsQuery,
  typeStatesQuery,
  workItemQuery,
} from '@/features/work-items/item-queries';
import { useKeepOffline, useOnline } from '@/hooks';
import { mapLimited } from '@/lib/map-limited';
import { keepWork } from '@/lib/offline-work';

const MAX_TASKS = 25;
const AT_ONCE = 2;
const DAY_MS = 24 * 60 * 60_000;
const WORK_ITEM_TYPE = 'System.WorkItemType';

/** Keeps my work on this device, when I turned that on in Settings. */
export function WorkKeeper() {
  const { settings } = useConnection();
  const keep = useKeepOffline();
  const project = settings.project?.trim() ?? '';
  const organization = settings.organization;
  const client = useQueryClient();

  useEffect(
    () => (keep && organization ? keepWork(client, organization) : undefined),
    [keep, client, organization],
  );
  return keep && project ? (
    <TaskLoader organization={organization} project={project} />
  ) : null;
}

/**
 * My tasks with their User Stories and comments, so they open offline without
 * having been opened before. Only what changed since the last time is asked for.
 */
function TaskLoader({
  organization,
  project,
}: {
  organization: string;
  project: string;
}) {
  const { api } = useConnection();
  const client = useQueryClient();
  const online = useOnline();
  const { data, isFetching } = useMyWork(organization, project);

  useEffect(() => {
    if (!data || !api || !online || isFetching) return;
    let stopped = false;
    const scope = { api, organization, project };
    const tasks = data.items.slice(0, MAX_TASKS);
    const parents = [...data.parents.values()].filter(({ id }) =>
      tasks.some((task) => task.fields?.['System.Parent'] === id),
    );
    const items = [
      ...new Map<number, WorkItem>(
        [...tasks, ...parents].map((item) => [item.id ?? 0, item]),
      ).values(),
    ];
    // The choices for "Move to".
    for (const type of new Set(tasks.map((task) => fieldString(task, WORK_ITEM_TYPE))))
      void client.prefetchQuery({ ...typeStatesQuery(scope, type), staleTime: DAY_MS });
    void mapLimited(items, AT_ONCE, async ({ id, rev }) => {
      if (stopped || !id) return;
      const item = workItemQuery(scope, id);
      const comments = commentsQuery(scope, id);
      const changed = client.getQueryData(item.queryKey)?.data.rev !== rev;
      if (changed) await client.prefetchQuery({ ...item, staleTime: 0 });
      if (changed || !client.getQueryData(comments.queryKey))
        await client.prefetchQuery({ ...comments, staleTime: 0 });
    });
    return () => {
      stopped = true;
    };
  }, [data, api, online, isFetching, organization, project, client]);

  return null;
}
