import type { AzureDevOpsApi } from '@core/api/azure-devops-api';
import type { WorkItem } from '@core/types';

/** Loads items with their links, in batches of 200 (the ADO limit). */
export async function fetchWorkItemsByIds(
  api: AzureDevOpsApi,
  project: string,
  ids: number[],
  signal?: AbortSignal,
): Promise<WorkItem[]> {
  const unique = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))];
  const items: WorkItem[] = [];
  for (let index = 0; index < unique.length; index += 200) {
    const batch = await api.getWorkItems({
      ids: unique.slice(index, index + 200),
      project,
      signal,
      expand: 'Relations',
    });
    items.push(...batch.data);
  }
  return items;
}
