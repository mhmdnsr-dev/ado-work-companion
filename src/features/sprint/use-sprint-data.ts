'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import type { AzureDevOpsApi } from '@core/api/azure-devops-api';
import { adoQueryKeys } from '@core/constants';
import {
  buildIterationBurndownChartPath,
  buildSprintBoard,
  buildSprintBurndownApply,
  buildSprintBurndownFromWorkItems,
  buildSprintBurndownModel,
  buildSprintStateBreakdown,
  filterWorkItemsByAssignee,
  getWorkItemParentId,
  isCountedSprintWork,
  isLeafWork,
  isSprintWorkDone,
  selectOpenSprintWork,
  summarizeSprintWork,
  type AnalyticsODataResponse,
  type SprintBurndownModel,
  type WorkItemSnapshotBurndownRow,
} from '@core/domain';
import { AdoClientError, type WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { useProjectOptions } from '@/features/work-items/use-project-options';

/** Everything in the sprint, plus the parents of its tasks that are planned elsewhere. */
async function loadSprintWorkItems(
  api: AzureDevOpsApi,
  params: { project: string; team: string; iterationId: string; signal?: AbortSignal },
): Promise<{ items: WorkItem[]; parents: WorkItem[] }> {
  const { project, signal } = params;
  const links = await api.getIterationWorkItems(params);
  const ids = (links.data.workItemRelations ?? [])
    .map((relation) => relation.target?.id)
    .filter((id): id is number => typeof id === 'number' && id > 0);
  if (ids.length === 0) return { items: [], parents: [] };
  // Relations tell leaf work (tasks) apart from containers (stories with tasks).
  const items = await fetchWorkItemsByIds(api, project, ids, signal);
  const missing = items
    .filter(isLeafWork)
    .map(getWorkItemParentId)
    .filter((id): id is number => id != null && !ids.includes(id));
  // Only headings on the board, so the sprint still shows without them.
  const parents = await fetchWorkItemsByIds(api, project, missing, signal).catch(
    () => [],
  );
  return { items, parents };
}

/**
 * The team's current sprint, its items, and the numbers for the chosen scope.
 * The burndown history loads only when it's on screen, so the board never waits
 * for it, or fails with it.
 */
export function useSprintData(scope: SprintScope, withBurndown: boolean) {
  const { api, settings } = useConnection();
  const { organization, project, team, selectedMember, isMemberView } = scope;
  const { stateLookup, typeLookup } = useProjectOptions({
    organization,
    project,
    loadPeople: false,
  });

  const sprintQuery = useQuery({
    queryKey: adoQueryKeys.dashboard.currentSprint(organization, project, team),
    enabled: Boolean(api && project && team),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      const [iterations, teamSettings] = await Promise.all([
        api.listTeamIterations({
          project,
          team,
          timeframe: 'current',
          signal,
        }),
        api.getTeamSettings({ project, team, signal }),
      ]);
      const current = iterations.data[0] ?? null;
      const areaPath = teamSettings.data.teamFieldValues?.[0]?.value ?? null;
      return { current, areaPath, teamSettings: teamSettings.data };
    },
  });

  const currentSprint = sprintQuery.data?.current ?? null;
  const areaPath = sprintQuery.data?.areaPath ?? null;

  const itemsQuery = useQuery({
    queryKey: adoQueryKeys.dashboard.sprintItems(organization, project, team),
    enabled: Boolean(api && project && team && currentSprint?.id),
    refetchOnWindowFocus: true,
    queryFn: async ({ signal }) => {
      if (!api || !currentSprint) throw new Error('Connection is not ready.');
      return loadSprintWorkItems(api, {
        project,
        team,
        iterationId: currentSprint.id,
        signal,
      });
    },
  });

  const sprintStart = currentSprint?.attributes?.startDate;
  const sprintEnd = currentSprint?.attributes?.finishDate;

  /** Remaining work per day from Analytics, or null without permission for it. */
  const burndownQuery = useQuery({
    queryKey: adoQueryKeys.dashboard.burndown(organization, project, team),
    enabled: Boolean(
      withBurndown &&
      api &&
      project &&
      team &&
      currentSprint?.path &&
      sprintStart &&
      sprintEnd,
    ),
    staleTime: 60_000,
    queryFn: async ({ signal }): Promise<SprintBurndownModel | null> => {
      if (!api || !currentSprint) throw new Error('Connection is not ready.');
      try {
        const result = await api.queryAnalytics<
          AnalyticsODataResponse<WorkItemSnapshotBurndownRow>
        >({
          project,
          entity: 'WorkItemSnapshot',
          apply: buildSprintBurndownApply({
            teamName: team,
            areaPath,
            iterationPath: currentSprint.path,
          }),
          orderby: 'DateValue',
          signal,
        });
        return buildSprintBurndownModel({
          rows: result.data.value,
          sprintStart: sprintStart!,
          sprintEnd: sprintEnd!,
        });
      } catch (error) {
        if (
          error instanceof AdoClientError &&
          (error.statusCode === 401 || error.statusCode === 403)
        )
          return null;
        throw error;
      }
    },
  });

  const sprintItems = useMemo(
    () => itemsQuery.data?.items ?? [],
    [itemsQuery.data?.items],
  );
  const parents = useMemo(
    () => itemsQuery.data?.parents ?? [],
    [itemsQuery.data?.parents],
  );

  const teamModel = useMemo(() => {
    if (!itemsQuery.data || !burndownQuery.isSuccess || !sprintStart || !sprintEnd)
      return null;
    return (
      burndownQuery.data ??
      buildSprintBurndownFromWorkItems({ items: sprintItems, sprintStart, sprintEnd })
    );
  }, [
    itemsQuery.data,
    burndownQuery.isSuccess,
    burndownQuery.data,
    sprintItems,
    sprintStart,
    sprintEnd,
  ]);

  const memberItems = useMemo(
    () =>
      selectedMember?.id ? filterWorkItemsByAssignee(sprintItems, selectedMember.id) : [],
    [sprintItems, selectedMember],
  );

  const memberModel = useMemo(() => {
    if (!isMemberView || !itemsQuery.data || !sprintStart || !sprintEnd) return null;
    // Same set and "done" rule as the summary, so the chart's end equals the hero.
    return buildSprintBurndownFromWorkItems({
      items: memberItems,
      sprintStart,
      sprintEnd,
      include: (item) => isCountedSprintWork(item, stateLookup),
      isCompleted: (item) => isSprintWorkDone(item, stateLookup),
    });
  }, [isMemberView, itemsQuery.data, memberItems, sprintStart, sprintEnd, stateLookup]);

  const scopedItems = isMemberView ? memberItems : sprintItems;
  const openWork = useMemo(
    () => selectOpenSprintWork(scopedItems, stateLookup),
    [scopedItems, stateLookup],
  );
  const board = useMemo(
    () =>
      buildSprintBoard({
        items: sprintItems,
        scoped: scopedItems,
        parents,
        stateLookup,
      }),
    [sprintItems, scopedItems, parents, stateLookup],
  );
  const breakdown = useMemo(
    () => buildSprintStateBreakdown(scopedItems, stateLookup),
    [scopedItems, stateLookup],
  );
  const workSummary = useMemo(
    () => summarizeSprintWork(scopedItems, stateLookup),
    [scopedItems, stateLookup],
  );

  return {
    sprintQuery,
    itemsQuery,
    burndownQuery,
    currentSprint,
    typeLookup,
    stateLookup,
    model: isMemberView ? memberModel : teamModel,
    /** Set when the team chart is an estimate and ADO may have a picture instead. */
    nativeChartPath:
      !isMemberView && teamModel?.source === 'rest' && currentSprint
        ? buildIterationBurndownChartPath({
            organization,
            project,
            team,
            iterationId: currentSprint.id,
            apiVersion: settings.apiVersion,
          })
        : undefined,
    items: sprintItems,
    board,
    openWork,
    breakdown,
    workSummary,
  };
}

export type SprintData = ReturnType<typeof useSprintData>;
