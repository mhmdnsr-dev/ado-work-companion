'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import type { IdentityRef } from '@core/types';
import { useConnection } from '@/components/providers';
import {
  readChosenTeam,
  readStoredMembers,
  writeChosenTeam,
  writeStoredMembers,
} from '@/features/sprint/sprint-scope-storage';
import { knownPeople, peopleText } from '@/features/sprint/sprint-people';
import { useDefaultTeam } from '@/features/sprint/use-default-team';
import { useCurrentUser } from '@/hooks';

/**
 * Whose sprint is shown: a team, and some of its members or everyone. Remembered per
 * project. `startAsMe` shows mine first, whoever was shown last.
 */
export function useSprintScope(startAsMe = false) {
  const { api, settings, hydrated } = useConnection();
  const organization = settings.organization;
  const project = settings.project?.trim() ?? '';

  const [teamName, setTeamName] = useState('');
  /** Null until someone is picked here. Empty is everyone. */
  const [pickedIds, setPickedIds] = useState<string[] | null>(null);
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

  const storedIds = useMemo(
    () => (resolvedTeam ? readStoredMembers(organization, project, resolvedTeam) : null),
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

  /** Me, if I'm on this team. */
  const myKey = members.some((member) => member.id === currentUserId)
    ? (currentUserId ?? '')
    : '';
  /** Empty for the whole team. */
  const selectedMembers = useMemo(() => {
    const me = knownPeople([myKey], members);
    const wanted = pickedIds ?? (startAsMe && myKey ? [myKey] : storedIds);
    if (wanted?.length === 0) return [];
    const found = knownPeople(wanted ?? [], members);
    return found.length > 0 ? found : me;
  }, [pickedIds, startAsMe, storedIds, myKey, members]);
  const memberKey = selectedMembers.map(({ id }) => id).join();
  const isMemberView = selectedMembers.length > 0;

  // Persist the automatic "Me" (or the people picked).
  useEffect(() => {
    if (!resolvedTeam || !memberKey) return;
    writeStoredMembers(organization, project, resolvedTeam, memberKey.split(','));
  }, [memberKey, organization, project, resolvedTeam]);

  const teamOptions = teams.map((team) => ({
    value: team.name,
    label: team.name,
    description: team.description,
  }));

  const memberOptions = members
    .map((member) => {
      const name = member.displayName ?? member.uniqueName ?? '';
      const mine = member.id === currentUserId;
      return {
        id: member.id!,
        name,
        label: mine ? `Me (${name || 'you'})` : name || member.id!,
        account: member.uniqueName ?? '',
      };
    })
    // Me first: it's the one ticked most.
    .sort((a, b) => Number(b.id === myKey) - Number(a.id === myKey));
  const isMe = memberKey !== '' && memberKey === myKey;
  const memberLabel = !isMemberView
    ? 'Everyone'
    : isMe
      ? memberOptions[0]!.label
      : peopleText(selectedMembers, currentUserId, 'Me');

  function changeTeam(value: string) {
    setTeamName(value);
    setPickedIds(null);
    writeChosenTeam(organization, project, value);
  }

  /** Nobody is everyone. */
  function changeMembers(ids: string[]) {
    setPickedIds(ids);
    if (resolvedTeam) writeStoredMembers(organization, project, resolvedTeam, ids);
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
    /** Changes with the people shown. */
    memberKey,
    memberIds: selectedMembers.map((member) => member.id!),
    memberLabel,
    /** "you, Lina and Sam", for the middle of a sentence. */
    peopleText: peopleText(selectedMembers, currentUserId, 'you'),
    memberOptions,
    changeMembers,
    myKey,
    /** Some members, instead of the whole team. */
    isMemberView,
    /** Several people's work together, so each task says whose it is. */
    isSeveral: selectedMembers.length !== 1,
    isMe,
  };
}

export type SprintScope = ReturnType<typeof useSprintScope>;
