'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import type { IdentityRef } from '@core/types';
import { useConnection } from '@/components/providers';
import {
  readStoredMember,
  readStoredTeam,
  TEAM_OVERVIEW,
  writeStoredMember,
  writeStoredTeam,
} from '@/features/sprint/sprint-scope-storage';
import { useCurrentUser } from '@/hooks';

/** Whose sprint is shown: a team, and one member or everyone. Remembered per project. */
export function useSprintScope() {
  const { api, settings, hydrated } = useConnection();
  const organization = settings.organization;
  const project = settings.project?.trim() ?? '';

  const [teamName, setTeamName] = useState('');
  const [memberId, setMemberId] = useState('');
  const storedTeam = useMemo(
    () => readStoredTeam(organization, project),
    [organization, project],
  );

  const teamsQuery = useQuery({
    queryKey: adoQueryKeys.dashboard.teams(organization, project),
    enabled: Boolean(api && hydrated && project),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listTeams({ project, signal });
    },
  });

  const teams = useMemo(() => teamsQuery.data?.data ?? [], [teamsQuery.data?.data]);
  const preferredTeam = teamName || storedTeam;
  const validPreferredTeam =
    preferredTeam && teams.some((team) => team.name === preferredTeam)
      ? preferredTeam
      : '';
  // Default to the first team once teams load so sprint charts appear without
  // an extra manual step.
  const resolvedTeam = validPreferredTeam || teams[0]?.name || '';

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
    if (storedMember === TEAM_OVERVIEW) return TEAM_OVERVIEW;
    if (storedMember && members.some((member) => member.id === storedMember)) {
      return storedMember;
    }
    if (currentUserId && members.some((member) => member.id === currentUserId)) {
      return currentUserId;
    }
    return TEAM_OVERVIEW;
  }, [memberId, storedMember, currentUserId, members]);

  /** Me, if I'm on this team. */
  const myKey = members.some((member) => member.id === currentUserId)
    ? (currentUserId ?? '')
    : '';
  const selectedMember =
    effectiveMemberKey === TEAM_OVERVIEW
      ? null
      : (members.find((member) => member.id === effectiveMemberKey) ?? null);
  const isMemberView = Boolean(selectedMember?.id);

  // Remember the automatic first-team default for the next visit.
  useEffect(() => {
    if (!hydrated || !project || !resolvedTeam) return;
    writeStoredTeam(organization, project, resolvedTeam);
  }, [hydrated, organization, project, resolvedTeam]);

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
    writeStoredTeam(organization, project, value);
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
