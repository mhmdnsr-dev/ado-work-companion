import { queryOptions } from '@tanstack/react-query';

import type { AzureDevOpsApi } from '@core/api';
import { adoQueryKeys } from '@core/constants';

interface Scope {
  api: AzureDevOpsApi | null;
  organization: string;
  project: string;
}

export function workItemQuery({ api, organization, project }: Scope, id: number) {
  return queryOptions({
    queryKey: adoQueryKeys.workItems.detail(organization, id),
    enabled: Boolean(api && id),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.getWorkItem({ id, project, expand: 'Relations', signal });
    },
  });
}

/** An item's comments, oldest first, like a chat. */
export function commentsQuery({ api, organization, project }: Scope, id: number) {
  return queryOptions({
    queryKey: adoQueryKeys.workItems.comments(organization, id),
    enabled: Boolean(api && id),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      const result = await api.listWorkItemComments({ id, project, top: 50, signal });
      return [...result.data].reverse();
    },
  });
}

/** The states a work item type can be in, in workflow order. */
export function typeStatesQuery({ api, organization, project }: Scope, type: string) {
  return queryOptions({
    queryKey: adoQueryKeys.workItems.meta.states(organization, project, type),
    enabled: Boolean(api && type),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listWorkItemTypeStates({ project, type, signal });
    },
  });
}
