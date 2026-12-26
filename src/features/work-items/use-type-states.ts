'use client';

import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { useConnection } from '@/components/providers';

/** The states a work item type can be in, in workflow order. */
export function useTypeStates(project: string, type: string) {
  const { api, settings } = useConnection();
  return useQuery({
    queryKey: adoQueryKeys.workItems.meta.states(settings.organization, project, type),
    enabled: Boolean(api && type),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listWorkItemTypeStates({ project, type, signal });
    },
  });
}
