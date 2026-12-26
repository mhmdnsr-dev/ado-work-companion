'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import type { AzureDevOpsApi } from '@core/api/azure-devops-api';
import { adoQueryKeys } from '@core/constants';
import {
  buildIterationBurndownChartPath,
  buildMemberSprintStats,
  buildSprintBurndownApply,
  buildSprintBurndownFromWorkItems,
  buildSprintBurndownModel,
  buildSprintSnapshotFromWorkItems,
  buildSprintStateBreakdown,
  filterWorkItemsByAssignee,
  isCountedSprintWork,
  isSprintWorkDone,
  selectOpenSprintWork,
  summarizeSprintWork,
  type AnalyticsODataResponse,
  type SprintChartsResult,
  type WorkItemSnapshotBurndownRow,
} from '@core/domain';
import { AdoClientError, type WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { useProjectOptions } from '@/features/work-items/use-project-options';

async function loadSprintWorkItems(
  api: AzureDevOpsApi,
  params: { project: string; team: string; iterationId: string; signal?: AbortSignal },
): Promise<WorkItem[]> {
  const links = await api.getIterationWorkItems({
    project: params.project,
    team: params.team,
    iterationId: params.iterationId,
    signal: params.signal,
  });
  const ids = (links.data.workItemRelations ?? [])
    .map((relation) => relation.target?.id)
    .filter((id): id is number => typeof id === 'number' && id > 0);
  if (ids.length === 0) return [];
  // Relations tell leaf work (tasks) apart from containers (stories with tasks).
  const items = await api.getWorkItems({
    ids,
    project: params.project,
    expand: 'Relations',
    signal: params.signal,
  });
  return items.data;
}

/** The team's current sprint, its items, and the numbers for the chosen scope. */
export function useSprintData(scope: SprintScope) {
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

  const chartsQuery = useQuery({
    queryKey: adoQueryKeys.dashboard.burndown(organization, project, team),
    enabled: Boolean(
      api &&
      project &&
      team &&
      currentSprint?.path &&
      currentSprint.attributes?.startDate &&
      currentSprint.attributes?.finishDate,
    ),
    staleTime: 60_000,
    queryFn: async ({ signal }): Promise<SprintChartsResult> => {
      if (!api || !currentSprint) throw new Error('Connection is not ready.');
      const sprintStart = currentSprint.attributes!.startDate!;
      const sprintEnd = currentSprint.attributes!.finishDate!;

      const items = await loadSprintWorkItems(api, {
        project,
        team,
        iterationId: currentSprint.id,
        signal,
      });

      const restBase = {
        items,
        snapshot: buildSprintSnapshotFromWorkItems(items),
        nativeChartPath: buildIterationBurndownChartPath({
          organization,
          project,
          team,
          iterationId: currentSprint.id,
          apiVersion: settings.apiVersion,
        }),
      };

      try {
        const apply = buildSprintBurndownApply({
          teamName: team,
          areaPath,
          iterationPath: currentSprint.path,
        });
        const result = await api.queryAnalytics<
          AnalyticsODataResponse<WorkItemSnapshotBurndownRow>
        >({
          project,
          entity: 'WorkItemSnapshot',
          apply,
          orderby: 'DateValue',
          signal,
        });
        return {
          ...restBase,
          model: buildSprintBurndownModel({
            rows: result.data.value,
            sprintStart,
            sprintEnd,
          }),
        };
      } catch (error) {
        if (
          error instanceof AdoClientError &&
          (error.statusCode === 401 || error.statusCode === 403)
        ) {
          return {
            ...restBase,
            model: buildSprintBurndownFromWorkItems({
              items,
              sprintStart,
              sprintEnd,
            }),
          };
        }
        throw error;
      }
    },
  });

  const teamModel = chartsQuery.data?.model ?? null;
  const teamSnapshot = chartsQuery.data?.snapshot ?? null;
  const nativeChartPath = chartsQuery.data?.nativeChartPath;
  const sprintItems = useMemo(
    () => chartsQuery.data?.items ?? [],
    [chartsQuery.data?.items],
  );

  const memberItems = useMemo(
    () =>
      selectedMember?.id ? filterWorkItemsByAssignee(sprintItems, selectedMember.id) : [],
    [sprintItems, selectedMember],
  );

  const memberStats = useMemo(
    () => (isMemberView ? buildMemberSprintStats(memberItems) : null),
    [isMemberView, memberItems],
  );

  const memberModel = useMemo(() => {
    if (
      !isMemberView ||
      !currentSprint?.attributes?.startDate ||
      !currentSprint.attributes.finishDate
    ) {
      return null;
    }
    // Same set and "done" rule as the summary, so the chart's end equals the hero.
    return buildSprintBurndownFromWorkItems({
      items: memberItems,
      sprintStart: currentSprint.attributes.startDate,
      sprintEnd: currentSprint.attributes.finishDate,
      include: (item) => isCountedSprintWork(item, stateLookup),
      isCompleted: (item) => isSprintWorkDone(item, stateLookup),
    });
  }, [isMemberView, memberItems, currentSprint, stateLookup]);

  const scopedItems = isMemberView ? memberItems : sprintItems;
  const openWork = useMemo(
    () => selectOpenSprintWork(scopedItems, stateLookup),
    [scopedItems, stateLookup],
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
    chartsQuery,
    currentSprint,
    typeLookup,
    stateLookup,
    model: isMemberView ? memberModel : teamModel,
    snapshot: isMemberView ? memberStats : teamSnapshot,
    memberStats,
    memberModel,
    /** Set when the team chart is an estimate and ADO may have a picture instead. */
    nativeChartPath:
      !isMemberView && teamModel?.source === 'rest' ? nativeChartPath : undefined,
    openWork,
    breakdown,
    workSummary,
  };
}

export type SprintData = ReturnType<typeof useSprintData>;
