import type { WorkItem } from '../types/work-items';
import type { IterationCandidate } from './iterations';
import { currentIterationPaths } from './my-work';
import { fieldString } from './work-item-fields';

export interface TeamSprint {
  team: string;
  /** What ADO calls the team's current sprint. It can be one that ended long ago. */
  sprint: IterationCandidate | null;
}

/**
 * The team to show first: the one whose sprint holds most of my recent work,
 * with a sprint running today ahead of one that has ended.
 */
export function pickDefaultTeam(
  teams: readonly TeamSprint[],
  myRecentItems: readonly WorkItem[],
  now: Date = new Date(),
): string {
  let best = { team: '', rank: -1, mine: 0 };
  for (const { team, sprint } of teams) {
    const path = sprint?.path || sprint?.name;
    const mine = path
      ? myRecentItems.filter((item) => fieldString(item, 'System.IterationPath') === path)
          .length
      : 0;
    // Go by the dates: ADO keeps `timeFrame: current` on a team's last sprint.
    const running =
      sprint != null &&
      currentIterationPaths(
        [{ ...sprint, attributes: { ...sprint.attributes, timeFrame: undefined } }],
        now,
      ).size > 0;
    const rank = (mine > 0 ? 2 : 0) + (running ? 1 : 0);
    if (rank > best.rank || (rank === best.rank && mine > best.mine))
      best = { team, rank, mine };
  }
  return best.team;
}
