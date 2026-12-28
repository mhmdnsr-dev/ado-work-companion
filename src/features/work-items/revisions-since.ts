import type { QueryClient } from '@tanstack/react-query';

import type { AzureDevOpsApi } from '@core/api/azure-devops-api';
import { adoQueryKeys } from '@core/constants';
import { changedSince } from '@core/domain';
import type { WorkItem } from '@core/types';

const PAGE = 20;
const KEEP_MS = 10 * 60_000;

interface Scope {
  api: AzureDevOpsApi;
  organization: string;
  project: string;
}

/**
 * An item's revisions since `since`, plus the one before for comparison. ADO
 * lists them oldest first, so this reads backwards from the end. Read once per
 * revision: after logging on one task, the day's other tasks aren't read again.
 */
export function revisionsSince(
  client: QueryClient,
  { api, organization, project }: Scope,
  item: WorkItem,
  since: Date,
): Promise<WorkItem[]> {
  return client.fetchQuery({
    queryKey: adoQueryKeys.history(
      organization,
      item.id!,
      item.rev ?? 0,
      since.toISOString(),
    ),
    staleTime: Infinity,
    gcTime: KEEP_MS,
    queryFn: ({ signal }) => readRevisions(api, item, project, since, signal),
  });
}

async function readRevisions(
  api: AzureDevOpsApi,
  item: WorkItem,
  project: string,
  since: Date,
  signal: AbortSignal,
): Promise<WorkItem[]> {
  let end = item.rev ?? 0;
  let revisions: WorkItem[] = [];
  while (end > 0) {
    const skip = Math.max(0, end - PAGE);
    const page = await api.listWorkItemRevisions({
      id: item.id!,
      project,
      top: end - skip,
      skip,
      signal,
    });
    revisions = [...page.data, ...revisions];
    if (page.data.length === 0 || !changedSince(page.data[0]!, since)) break;
    end = skip;
  }
  return revisions;
}
