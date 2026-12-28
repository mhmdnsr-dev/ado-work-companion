'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import {
  buildWorkItemStateLookup,
  buildWorkItemTypeLookup,
  flattenClassificationPaths,
  type IterationCandidate,
} from '@core/domain';
import type { IdentityRef } from '@core/types';
import { useConnection } from '@/components/providers';

/** Teams, types and sprints change far less often than the work in them. */
const FACTS_STALE_MS = 10 * 60_000;

/**
 * The project's teams, work item types, people, and iterations, shared by every
 * screen that lists or edits work items. People take one request per team, so
 * pass `loadPeople: false` until a form needs them.
 */
export function useProjectOptions({
  organization,
  project,
  teamId = '',
  loadPeople = true,
}: {
  organization: string;
  project: string;
  teamId?: string;
  loadPeople?: boolean;
}) {
  const { api } = useConnection();

  const teamsQuery = useQuery({
    queryKey: adoQueryKeys.projectFacts.teams(organization, project),
    // Only people and one team's sprints need them.
    enabled: Boolean(api && project && (loadPeople || teamId)),
    staleTime: FACTS_STALE_MS,
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listTeams({ project, signal });
    },
  });

  const typesQuery = useQuery({
    queryKey: adoQueryKeys.projectFacts.types(organization, project),
    enabled: Boolean(api && project),
    staleTime: FACTS_STALE_MS,
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listWorkItemTypes({ project, signal });
    },
  });

  const teams = teamsQuery.data?.data ?? [];
  const workItemTypes = useMemo(
    () => typesQuery.data?.data ?? [],
    [typesQuery.data?.data],
  );
  const stateLookup = useMemo(
    () => buildWorkItemStateLookup(workItemTypes),
    [workItemTypes],
  );
  const typeLookup = useMemo(
    () => buildWorkItemTypeLookup(workItemTypes),
    [workItemTypes],
  );
  const selectedTeam = teams.find((team) => team.id === teamId || team.name === teamId);
  const teamName = selectedTeam?.name ?? '';

  const membersQuery = useQuery({
    queryKey: adoQueryKeys.projectFacts.members(
      organization,
      project,
      teamName || '__all__',
    ),
    enabled: Boolean(api && project && loadPeople && teams.length > 0),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      const targetTeams = teamName
        ? teams.filter((team) => team.name === teamName)
        : teams.slice(0, 8);
      const collected: IdentityRef[] = [];
      for (const team of targetTeams) {
        const result = await api.listTeamMembers({
          project,
          team: team.name,
          signal,
        });
        for (const member of result.data) {
          if (member.identity) collected.push(member.identity);
        }
      }
      return {
        data: collected.map((identity) => ({ identity })),
        inspection: undefined,
      };
    },
  });

  const iterationsQuery = useQuery({
    queryKey: adoQueryKeys.projectFacts.iterations(
      organization,
      project,
      teamName || 'project',
    ),
    enabled: Boolean(api && project),
    staleTime: FACTS_STALE_MS,
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      if (teamName) {
        return api.listTeamIterations({ project, team: teamName, signal });
      }
      const tree = await api.getClassificationNode({
        project,
        structureGroup: 'iterations',
        depth: 5,
        signal,
      });
      const paths = flattenClassificationPaths(tree.data);
      return {
        data: paths.map((item) => ({
          id: item.path,
          name: item.name.split('\\').pop() ?? item.name,
          path: item.path,
          attributes: item.attributes,
        })),
        inspection: tree.inspection,
      };
    },
  });

  const people = useMemo(() => {
    const map = new Map<string, IdentityRef>();
    for (const member of membersQuery.data?.data ?? []) {
      const identity = member.identity;
      if (!identity?.id) continue;
      map.set(identity.id, identity);
    }
    return [...map.values()].sort((a, b) =>
      (a.displayName ?? '').localeCompare(b.displayName ?? ''),
    );
  }, [membersQuery.data?.data]);

  const iterations = useMemo<IterationCandidate[]>(
    () =>
      (iterationsQuery.data?.data ?? []).map((iteration) => {
        const rawAttributes: Record<string, unknown> | undefined =
          'attributes' in iteration && iteration.attributes
            ? (iteration.attributes as Record<string, unknown>)
            : undefined;
        const attributes = rawAttributes
          ? {
              startDate:
                typeof rawAttributes.startDate === 'string'
                  ? rawAttributes.startDate
                  : null,
              finishDate:
                typeof rawAttributes.finishDate === 'string'
                  ? rawAttributes.finishDate
                  : null,
              timeFrame:
                typeof rawAttributes.timeFrame === 'string'
                  ? rawAttributes.timeFrame
                  : undefined,
            }
          : undefined;
        return {
          name: iteration.name,
          path: iteration.path || iteration.name,
          attributes,
        };
      }),
    [iterationsQuery.data?.data],
  );

  const iterationOptions = useMemo(
    () =>
      iterations.map((iteration) => ({
        value: iteration.path || iteration.name,
        label: iteration.name,
        description: iteration.path,
      })),
    [iterations],
  );

  return {
    teams,
    teamName,
    workItemTypes,
    typesLoading: typesQuery.isLoading,
    stateLookup,
    typeLookup,
    people,
    peopleLoading: membersQuery.isLoading,
    iterations,
    /** The same iterations, ready for a select. */
    iterationOptions,
    iterationsLoading: iterationsQuery.isLoading,
  };
}
