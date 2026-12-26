import type { AzureDevOpsApi } from '@core/api/azure-devops-api';
import { changedSince } from '@core/domain';
import type { WorkItem } from '@core/types';

const PAGE = 20;

/**
 * An item's revisions since `since`, plus the one before for comparison. ADO
 * lists them oldest first, so this reads backwards from the end.
 */
export async function revisionsSince(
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
