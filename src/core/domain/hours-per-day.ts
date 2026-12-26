import type { TeamMemberCapacity, TeamSettingsIteration } from '../types/metadata';

/** Where a person's hours per day come from. */
export type HoursSource =
  { kind: 'settings' } | { kind: 'sprint'; name: string } | { kind: 'default' };

/** Enough to step over a sprint or two nobody planned. */
const MAX_SPRINTS = 4;

/** The running sprint, then the ones before it, newest first. */
export function sprintsToAskForHours(
  sprints: readonly TeamSettingsIteration[],
  now: Date,
): TeamSettingsIteration[] {
  const start = ({ attributes }: TeamSettingsIteration) =>
    Date.parse(attributes?.startDate ?? '');
  return sprints
    .filter((sprint) => start(sprint) <= now.getTime())
    .sort((a, b) => start(b) - start(a))
    .slice(0, MAX_SPRINTS);
}

/** A person's planned hours per day, over all their activities. Null when empty. */
export function plannedHoursPerDay(
  members: readonly TeamMemberCapacity[],
  userId: string,
): number | null {
  const mine = members.find(({ teamMember }) => teamMember?.id === userId);
  const hours = (mine?.activities ?? []).reduce(
    (sum, { capacityPerDay }) => sum + (capacityPerDay ?? 0),
    0,
  );
  return hours > 0 && hours <= 24 ? Math.round(hours * 100) / 100 : null;
}
