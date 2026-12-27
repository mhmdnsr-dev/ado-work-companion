'use client';

import { useQueries, useQuery } from '@tanstack/react-query';

import { useConnection } from '@/components/providers';
import { typeStatesQuery } from '@/features/work-items/item-queries';

function useStatesQuery(project: string) {
  const { api, settings } = useConnection();
  const { organization } = settings;
  return (type: string) => typeStatesQuery({ api, organization, project }, type);
}

/** The states a work item type can be in, in workflow order. */
export function useTypeStates(project: string, type: string) {
  return useQuery(useStatesQuery(project)(type));
}

/** The same for several types, in the order given. */
export function useStatesOfTypes(project: string, types: readonly string[]) {
  return useQueries({ queries: types.map(useStatesQuery(project)) });
}
