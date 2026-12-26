'use client';

import { useQueries, useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { useConnection } from '@/components/providers';

function useStatesQuery(project: string) {
  const { api, settings } = useConnection();
  return (type: string) => ({
    queryKey: adoQueryKeys.workItems.meta.states(settings.organization, project, type),
    enabled: Boolean(api && type),
    queryFn: async ({ signal }: { signal: AbortSignal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listWorkItemTypeStates({ project, type, signal });
    },
  });
}

/** The states a work item type can be in, in workflow order. */
export function useTypeStates(project: string, type: string) {
  return useQuery(useStatesQuery(project)(type));
}

/** The same for several types, in the order given. */
export function useStatesOfTypes(project: string, types: readonly string[]) {
  return useQueries({ queries: types.map(useStatesQuery(project)) });
}
