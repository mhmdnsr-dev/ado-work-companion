import type { WorkItem } from '../types/work-items';
import { fieldNumber, fieldString } from './work-item-fields';
import { workItemStateCategory, type WorkItemStateLookup } from './work-item-hierarchy';

/** Long enough that a weekend with a day either side doesn't count as stuck. */
export const QUIET_DAYS = 4;
const DAY = 86_400_000;
const MAX_REMEMBERED = 200;

export type WorkItemNudge =
  { kind: 'blocked' } | { kind: 'no-hours-left' } | { kind: 'quiet'; days: number };

/** Tagged "Blocked", as a whole tag in any case. */
export function isTaggedBlocked(item: WorkItem): boolean {
  return fieldString(item, 'System.Tags')
    .toLowerCase()
    .split(';')
    .some((tag) => tag.trim() === 'blocked');
}

/** The one thing worth pointing out about an unfinished item, or null. */
export function workItemNudge(
  item: WorkItem,
  stateLookup?: WorkItemStateLookup,
  now: Date = new Date(),
): WorkItemNudge | null {
  const category = workItemStateCategory(item, stateLookup);
  if (category === 'completed' || category === 'removed') return null;

  if (isTaggedBlocked(item)) return { kind: 'blocked' };

  // Not started is simply waiting its turn, and resolved waits for someone else.
  if (category !== 'inProgress') return null;
  if (fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork') === 0)
    return { kind: 'no-hours-left' };

  const days = Math.floor(
    (now.getTime() - Date.parse(fieldString(item, 'System.ChangedDate'))) / DAY,
  );
  return days >= QUIET_DAYS ? { kind: 'quiet', days } : null;
}

/** Item ID to the version it was dismissed at. */
export type DismissedNudges = Record<string, number>;

export function parseDismissedNudges(
  raw: string | null,
  organization: string,
): DismissedNudges {
  try {
    const parsed = JSON.parse(raw ?? 'null') as {
      organization?: unknown;
      items?: unknown;
    } | null;
    if (parsed?.organization !== organization || !Array.isArray(parsed.items)) return {};
    return Object.fromEntries(
      parsed.items.filter(
        (entry): entry is [string, number] =>
          Array.isArray(entry) &&
          typeof entry[0] === 'string' &&
          typeof entry[1] === 'number',
      ),
    );
  } catch {
    return {};
  }
}

/** Dismissed until the item changes: a new version can be worth a new nudge. */
export function isNudgeDismissed(item: WorkItem, dismissed: DismissedNudges): boolean {
  return item.rev != null && dismissed[String(item.id)] === item.rev;
}

/** What to store after dismissing. A list, because it keeps the newest last. */
export function dismissNudge(
  item: WorkItem,
  dismissed: DismissedNudges,
  organization: string,
): string {
  const id = String(item.id);
  const items = Object.entries(dismissed).filter(([key]) => key !== id);
  return JSON.stringify({
    organization,
    items: [...items, [id, item.rev]].slice(-MAX_REMEMBERED),
  });
}
