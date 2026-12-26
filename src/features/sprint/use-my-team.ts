'use client';

import { readChosenTeam } from '@/features/sprint/sprint-scope-storage';
import { useDefaultTeam } from '@/features/sprint/use-default-team';

/** The team chosen on the Sprint screen, or else the likeliest one. */
export function useMyTeam(organization: string, project: string, enabled: boolean) {
  // Read each time: it can be changed on the Sprint screen.
  const chosen = readChosenTeam(organization, project);
  const likely = useDefaultTeam(organization, project, enabled && !chosen);
  return {
    team: chosen || likely.data || '',
    /** Looked, and there is no team to ask about. */
    none: !chosen && (likely.isError || likely.data === ''),
  };
}
