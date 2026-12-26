'use client';

import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import {
  DEFAULT_DAILY_TARGET,
  plannedHoursPerDay,
  sprintsToAskForHours,
  type HoursSource,
} from '@core/domain';
import { useConnection } from '@/components/providers';
import { useMyTeam } from '@/features/sprint/use-my-team';
import { useCurrentUser, useDailyTarget } from '@/hooks';

export interface HoursPerDay {
  hours: number;
  source: HoursSource;
  /** Still asking Azure DevOps, so the hours may change. */
  loading: boolean;
}

/**
 * The hours I'm expected to log per day: my own number from Settings, or else my
 * capacity in the team's sprint, or in the latest sprint that has it.
 */
export function useHoursPerDay(): HoursPerDay {
  const { api, settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  const [own] = useDailyTarget();
  const organization = settings.organization;
  const project = settings.project?.trim() ?? '';
  const ask = own === null && Boolean(api && project);

  const { team, none } = useMyTeam(organization, project, ask);

  const planned = useQuery({
    queryKey: adoQueryKeys.dashboard.hoursPerDay(
      organization,
      project,
      team,
      currentUserId ?? '',
    ),
    enabled: Boolean(ask && team && currentUserId),
    staleTime: 10 * 60_000,
    // The default is good enough to go on with.
    retry: false,
    queryFn: async ({ signal }) => {
      if (!api || !currentUserId) throw new Error('Connection is not ready.');
      const { data } = await api.listTeamIterations({ project, team, signal });
      for (const sprint of sprintsToAskForHours(data, new Date())) {
        const members = await api.listIterationCapacities({
          project,
          team,
          iterationId: sprint.id,
          signal,
        });
        const hours = plannedHoursPerDay(members.data, currentUserId);
        if (hours !== null) return { hours, sprint: sprint.name };
      }
      return null;
    },
  });

  if (own !== null) return { hours: own, source: { kind: 'settings' }, loading: false };
  if (planned.data)
    return {
      hours: planned.data.hours,
      source: { kind: 'sprint', name: planned.data.sprint },
      loading: false,
    };
  return {
    hours: DEFAULT_DAILY_TARGET,
    source: { kind: 'default' },
    loading: ask && !none && planned.isPending,
  };
}

/** "from your capacity in Sprint 2", to follow a number of hours. */
export function hoursSourceText(source: HoursSource): string {
  if (source.kind === 'settings') return 'set by you in Settings';
  return source.kind === 'sprint'
    ? `from your capacity in ${source.name}`
    : 'the default, as your capacity isn’t filled in';
}
