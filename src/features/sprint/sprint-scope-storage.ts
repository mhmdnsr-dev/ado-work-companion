import { STORAGE_KEYS } from '@core/constants';

/** What older versions saved for everyone on the team. */
const TEAM_OVERVIEW = '__team__';

/** A team the person picked themselves. The automatic one is worked out again. */
export function readChosenTeam(organization: string, project: string): string {
  if (typeof window === 'undefined' || !organization || !project) return '';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.DASHBOARD_TEAM);
    if (!raw) return '';
    const parsed = JSON.parse(raw) as {
      organization?: string;
      project?: string;
      team?: string;
      chosen?: boolean;
    };
    if (
      parsed.organization === organization &&
      parsed.project === project &&
      // Older versions also saved the first team in the list, without this mark.
      parsed.chosen === true &&
      typeof parsed.team === 'string'
    ) {
      return parsed.team;
    }
  } catch {
    return '';
  }
  return '';
}

export function writeChosenTeam(organization: string, project: string, team: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    STORAGE_KEYS.DASHBOARD_TEAM,
    JSON.stringify({ organization, project, team, chosen: true }),
  );
}

interface LikelyTeam {
  organization: string;
  project: string;
  team: string;
  /** When it was worked out. */
  at: number;
}

export function readLikelyTeam(organization: string, project: string): LikelyTeam | null {
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(STORAGE_KEYS.LIKELY_TEAM) ?? 'null',
    ) as Partial<LikelyTeam> | null;
    return saved?.organization === organization &&
      saved.project === project &&
      typeof saved.at === 'number' &&
      saved.team
      ? (saved as LikelyTeam)
      : null;
  } catch {
    return null;
  }
}

export function writeLikelyTeam(likely: LikelyTeam) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.LIKELY_TEAM, JSON.stringify(likely));
  } catch {
    // Without storage it is worked out on each visit.
  }
}

/** Whose sprint was shown last: nobody named means everyone, null means not saved. */
export function readStoredMembers(
  organization: string,
  project: string,
  team: string,
): string[] | null {
  if (typeof window === 'undefined' || !organization || !project || !team) return null;
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(STORAGE_KEYS.DASHBOARD_MEMBER) ?? 'null',
    ) as {
      organization?: string;
      project?: string;
      team?: string;
      memberIds?: unknown;
      /** One person, from older versions. */
      memberId?: unknown;
    } | null;
    if (
      parsed?.organization !== organization ||
      parsed.project !== project ||
      parsed.team !== team
    )
      return null;
    const { memberIds, memberId } = parsed;
    if (Array.isArray(memberIds))
      return memberIds.filter((id): id is string => typeof id === 'string');
    if (typeof memberId !== 'string') return null;
    return memberId === '' || memberId === TEAM_OVERVIEW ? [] : [memberId];
  } catch {
    return null;
  }
}

export function writeStoredMembers(
  organization: string,
  project: string,
  team: string,
  memberIds: readonly string[],
) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    STORAGE_KEYS.DASHBOARD_MEMBER,
    JSON.stringify({ organization, project, team, memberIds }),
  );
}
