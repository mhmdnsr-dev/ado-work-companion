import type { NotificationSubscription } from '../../types/metadata';
import type { AdoTransport } from '../transport';
import type { AdoRequestResult } from '../types';

const PATH = '_apis/notification/subscriptions';
const QUERY = { 'api-version': '7.1' };

/**
 * My notification subscriptions. Following a work item is one of these, with an
 * "Artifact" filter naming the item.
 * @see https://learn.microsoft.com/en-us/rest/api/azure/devops/notification/subscriptions?view=azure-devops-rest-7.1
 */
export async function listSubscriptions(
  transport: AdoTransport,
  options?: { signal?: AbortSignal },
): Promise<AdoRequestResult<NotificationSubscription[]>> {
  const result = await transport.request<{ value?: NotificationSubscription[] }>({
    method: 'GET',
    path: PATH,
    project: null,
    query: QUERY,
    signal: options?.signal,
    retry: true,
  });
  return { data: result.data.value ?? [], inspection: result.inspection };
}

export async function followWorkItem(
  transport: AdoTransport,
  options: { id: number },
): Promise<AdoRequestResult<NotificationSubscription>> {
  return transport.request<NotificationSubscription>({
    method: 'POST',
    path: PATH,
    project: null,
    query: QUERY,
    body: {
      filter: {
        type: 'Artifact',
        artifactType: 'WorkItem',
        artifactId: String(options.id),
      },
    },
    retry: false,
  });
}

export async function deleteSubscription(
  transport: AdoTransport,
  options: { id: string },
): Promise<AdoRequestResult<unknown>> {
  return transport.request({
    method: 'DELETE',
    path: `${PATH}/${encodeURIComponent(options.id)}`,
    project: null,
    query: QUERY,
    retry: false,
  });
}
