'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import type { IdentityRef } from '@core/types';
import { useConnection } from '@/components/providers';
import {
  readChosenTeam,
  readStoredMember,
  TEAM_OVERVIEW,
  writeChosenTeam,
  writeStoredMember,
} from '@/features/sprint/sprint-scope-storage';
import { useDefaultTeam } from '@/features/sprint/use-default-team';
import { useCurrentUser } from '@/hooks';

/**
 * Whose sprint is shown: a team, and one member or everyone. Remembered per
 * project. `startAsMe` shows mine first, whoever was shown last.
 */
export function useSprintScope(startAsMe = false) {
  const { api, settings, hydrated } = useConnection();
  const organization = settings.organization;
  const project = settings.project?.trim() ?? '';

  const [teamName, setTeamName] = useState('');
  const [memberId, setMemberId] = useState('');
  const chosenTeam = useMemo(
    () => readChosenTeam(organization, project),
    [organization, project],
  );

  const teamsQuery = useQuery({
    queryKey: adoQueryKeys.projectFacts.teams(organization, project),
    enabled: Boolean(api && hydrated && project),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listTeams({ project, signal });
    },
  });

  const teams = useMemo(() => teamsQuery.data?.data ?? [], [teamsQuery.data?.data]);
  const listed = teamsQuery.data !== undefined;
  // Trusted until the list says otherwise, so the sprint needn't wait for it.
  const known = (name = '') =>
    name && (!listed || teams.some((team) => team.name === name)) ? name : '';
  const preferredTeam = known(teamName || chosenTeam);
  const needsDefault = !preferredTeam && (!listed || teams.length > 1);
  const defaultTeamQuery = useDefaultTeam(organization, project, needsDefault);
  const looking = teamsQuery.isPending || (needsDefault && defaultTeamQuery.isPending);
  const resolvedTeam =
    preferredTeam ||
    known(defaultTeamQuery.data) ||
    (looking ? '' : (teams[0]?.name ?? ''));
  const findingTeam = looking && !resolvedTeam;

  const storedMember = useMemo(
    () => (resolvedTeam ? readStoredMember(organization, project, resolvedTeam) : null),
    [organization, project, resolvedTeam],
  );

  const { currentUserId } = useCurrentUser();

  const membersQuery = useQuery({
    queryKey: adoQueryKeys.dashboard.members(organization, project, resolvedTeam),
    enabled: Boolean(api && project && resolvedTeam),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listTeamMembers({ project, team: resolvedTeam, signal });
    },
  });

  const members = useMemo(() => {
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

  const effectiveMemberKey = useMemo(() => {
    if (memberId === TEAM_OVERVIEW) return TEAM_OVERVIEW;
    if (memberId && members.some((member) => member.id === memberId)) return memberId;
    if (startAsMe && members.some((member) => member.id === currentUserId))
      return currentUserId!;
    if (storedMember === TEAM_OVERVIEW) return TEAM_OVERVIEW;
    if (storedMember && members.some((member) => member.id === storedMember)) {
      return storedMember;
    }
    if (currentUserId && members.some((member) => member.id === currentUserId)) {
      return currentUserId;
    }
    return TEAM_OVERVIEW;
  }, [memberId, startAsMe, storedMember, currentUserId, members]);

  /** Me, if I'm on this team. */
  const myKey = members.some((member) => member.id === currentUserId)
    ? (currentUserId ?? '')
    : '';
  const selectedMember =
    effectiveMemberKey === TEAM_OVERVIEW
      ? null
      : (members.find((member) => member.id === effectiveMemberKey) ?? null);
  const isMemberView = Boolean(selectedMember?.id);

  // Persist the automatic "Me" (or manually picked member) selection.
  useEffect(() => {
    if (!resolvedTeam || effectiveMemberKey === TEAM_OVERVIEW) return;
    writeStoredMember(organization, project, resolvedTeam, effectiveMemberKey);
  }, [effectiveMemberKey, organization, project, resolvedTeam]);

  const teamOptions = teams.map((team) => ({
    value: team.name,
    label: team.name,
    description: team.description,
  }));

  const memberOptions = [
    {
      value: TEAM_OVERVIEW,
      label: 'Everyone',
      description: 'Sprint summary for the whole team',
    },
    ...members.map((member) => ({
      value: member.id!,
      label:
        member.id === currentUserId
          ? `Me (${member.displayName ?? member.uniqueName ?? 'you'})`
          : (member.displayName ?? member.uniqueName ?? member.id!),
      description: member.uniqueName,
    })),
  ];
  const memberLabel =
    memberOptions.find((option) => option.value === effectiveMemberKey)?.label ??
    'Everyone';

  function changeTeam(value: string) {
    setTeamName(value);
    setMemberId('');
    writeChosenTeam(organization, project, value);
  }

  function changeMember(value: string) {
    setMemberId(value);
    if (resolvedTeam) writeStoredMember(organization, project, resolvedTeam, value);
  }

  return {
    organization,
    project,
    teamsQuery,
    membersQuery,
    teams,
    team: resolvedTeam,
    /** Working out which team to open first. */
    findingTeam,
    teamOptions,
    changeTeam,
    memberKey: effectiveMemberKey,
    memberLabel,
    memberOptions,
    changeMember,
    myKey,
    /** Null for the whole team. */
    selectedMember,
    isMemberView,
    isMe: isMemberView && selectedMember?.id === currentUserId,
  };
}

export type SprintScope = ReturnType<typeof useSprintScope>;
