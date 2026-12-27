import { STORAGE_KEYS } from '@core/constants';

/** Stands for "everyone on the team" where a member ID is expected. */
export const TEAM_OVERVIEW = '__team__';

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

export function readStoredMember(
  organization: string,
  project: string,
  team: string,
): string | null {
  if (typeof window === 'undefined' || !organization || !project || !team) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.DASHBOARD_MEMBER);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      organization?: string;
      project?: string;
      team?: string;
      memberId?: string;
    };
    if (
      parsed.organization === organization &&
      parsed.project === project &&
      parsed.team === team &&
      typeof parsed.memberId === 'string'
    ) {
      if (parsed.memberId === '') return TEAM_OVERVIEW;
      return parsed.memberId;
    }
  } catch {
    return null;
  }
  return null;
}

export function writeStoredMember(
  organization: string,
  project: string,
  team: string,
  memberId: string,
) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    STORAGE_KEYS.DASHBOARD_MEMBER,
    JSON.stringify({ organization, project, team, memberId }),
  );
}
