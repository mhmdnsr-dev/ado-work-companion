import { STORAGE_KEYS } from '@core/constants';

/** Stands for "everyone on the team" where a member ID is expected. */
export const TEAM_OVERVIEW = '__team__';

export function readStoredTeam(organization: string, project: string): string {
  if (typeof window === 'undefined' || !organization || !project) return '';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.DASHBOARD_TEAM);
    if (!raw) return '';
    const parsed = JSON.parse(raw) as {
      organization?: string;
      project?: string;
      team?: string;
    };
    if (
      parsed.organization === organization &&
      parsed.project === project &&
      typeof parsed.team === 'string'
    ) {
      return parsed.team;
    }
  } catch {
    return '';
  }
  return '';
}

export function writeStoredTeam(organization: string, project: string, team: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    STORAGE_KEYS.DASHBOARD_TEAM,
    JSON.stringify({ organization, project, team }),
  );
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
