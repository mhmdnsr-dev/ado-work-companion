import type { WorkItem } from '../types/work-items';
import { describeHistory, OTHER_CHANGE, type HistoryEntry } from './work-item-history';

/** The revision of each item I last looked at, kept on this device. */
export interface SeenItems {
  /** When this device started keeping track. Nothing older is news. */
  started: string;
  /** Item ID and revision, last looked at last. */
  revs: ReadonlyArray<readonly [id: number, rev: number]>;
}

/** An item with revisions I haven't looked at. */
export interface UnseenItem {
  id: number;
  /** The last revision I looked at. 0 when the item is new to me. */
  from: number;
  rev: number;
}

type ItemRev = Pick<WorkItem, 'id' | 'rev'>;

const MAX_SEEN = 500;
/** Revisions read per item. Enough for a holiday, and one request. */
const MAX_REVISIONS = 50;

function parseAll(raw: string | null): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(raw ?? '{}');
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** Null when this project isn't tracked yet, or what was saved can't be read. */
export function parseSeenItems(raw: string | null, scope: string): SeenItems | null {
  const all = parseAll(raw);
  const saved = Object.hasOwn(all, scope) ? all[scope] : null;
  if (typeof saved !== 'object' || saved === null) return null;
  const { started, revs } = saved as Record<string, unknown>;
  if (typeof started !== 'string' || Number.isNaN(Date.parse(started))) return null;
  if (!Array.isArray(revs)) return null;
  return {
    started,
    revs: revs.filter(
      (pair): pair is [number, number] =>
        Array.isArray(pair) && pair.length === 2 && pair.every(Number.isInteger),
    ),
  };
}

/** The new text to store. Other projects keep theirs. */
export function writeSeenItems(
  raw: string | null,
  scope: string,
  seen: SeenItems,
): string {
  return JSON.stringify({ ...parseAll(raw), [scope]: seen });
}

/** What is there on the first day counts as seen, or everything would be news. */
export function startSeenItems(items: readonly ItemRev[], now: Date): SeenItems {
  return markItemsSeen({ started: now.toISOString(), revs: [] }, items);
}

/** The same object when nothing is newer than what was seen. */
export function markItemsSeen(seen: SeenItems, items: readonly ItemRev[]): SeenItems {
  const revs = new Map(seen.revs);
  let changed = false;
  for (const { id, rev } of items) {
    if (!id || !rev || rev <= (revs.get(id) ?? 0)) continue;
    // Out and in again, so the oldest are the first to go.
    revs.delete(id);
    revs.set(id, rev);
    changed = true;
  }
  return changed ? { ...seen, revs: [...revs].slice(-MAX_SEEN) } : seen;
}

export const seenRev = (seen: SeenItems, id: number): number =>
  seen.revs.find(([other]) => other === id)?.[1] ?? 0;

export function unseenItems(seen: SeenItems, items: readonly ItemRev[]): UnseenItem[] {
  const revs = new Map(seen.revs);
  return items.flatMap(({ id, rev }) => {
    const from = revs.get(id ?? 0) ?? 0;
    return id && rev && rev > from ? [{ id, from, rev }] : [];
  });
}

/** Which revisions to read: the unseen ones, and the one before to compare with. */
export function unseenPage({ from, rev }: UnseenItem): { skip: number; top: number } {
  const skip = Math.max(0, from - 1, rev - MAX_REVISIONS);
  return { skip, top: rev - skip };
}

const idOf = (item: WorkItem | undefined, field: string): string => {
  const person = item?.fields?.[field];
  return typeof person === 'object' && person !== null && 'id' in person
    ? String(person.id)
    : '';
};

/**
 * What other people changed after the revision I last saw, newest first. For an
 * item that is new to me it starts with who gave it to me.
 */
export function changesByOthers(params: {
  /** Oldest first, as `unseenPage` asks for them. */
  revisions: readonly WorkItem[];
  from: number;
  userId: string;
  started: string;
}): HistoryEntry[] {
  const { revisions, from, userId, started } = params;
  const byRev = new Map(revisions.map((revision) => [revision.rev, revision]));
  const others = (entry: HistoryEntry) =>
    idOf(byRev.get(entry.rev), 'System.ChangedBy') !== userId;
  const real = describeHistory(revisions)
    .map((entry) => ({
      ...entry,
      // Links and board order change all the time and say nothing.
      changes: entry.changes.filter((change) => change !== OTHER_CHANGE),
    }))
    .filter((entry) => entry.rev > from && others(entry));
  const news = real.filter(({ changes }) => changes.length > 0);
  if (from > 0) return news;

  // New to me: what came before it was mine isn't my news.
  const assigned = revisions.findLast(
    (revision, index) =>
      idOf(revision, 'System.AssignedTo') === userId &&
      idOf(revisions[index - 1], 'System.AssignedTo') !== userId &&
      (index > 0 || revision.rev === 1),
  );
  const start = Date.parse(started);
  return news
    .filter(({ rev, date }) => rev >= (assigned?.rev ?? 0) && Date.parse(date) >= start)
    .map((entry) =>
      entry.rev === assigned?.rev ? { ...entry, changes: ['Assigned to you'] } : entry,
    );
}

/** Of these only the latest still holds. The rest, such as logged hours, add up. */
const REPLACED =
  /^(Moved to sprint|Moved to|Set|Cleared remaining|Assigned to|Unassigned)/;
const KIND: Record<string, string> = {
  'Cleared remaining': 'Set',
  Unassigned: 'Assigned to',
};

/** What matters most, as a row has room for little. */
const FIRST = /^(Assigned to you|Moved to (?!sprint))/;

/** "Lina Haddad: Moved to Resolved, commented 2 times". Empty without changes. */
export function changeSummary(entries: readonly HistoryEntry[]): string {
  const people = [...new Set(entries.map(({ who }) => who || 'Someone'))];
  if (people.length === 0) return '';
  const counts = new Map<string, number>();
  const kinds = new Set<string>();
  for (const change of entries.flatMap(({ changes }) => changes)) {
    const start = REPLACED.exec(change)?.[1];
    if (start) {
      const kind = KIND[start] ?? start;
      if (kinds.has(kind)) continue;
      kinds.add(kind);
    }
    counts.set(change, (counts.get(change) ?? 0) + 1);
  }
  const facts = [...counts]
    .sort(([a], [b]) => Number(FIRST.test(b)) - Number(FIRST.test(a)))
    .map(([change, count], index) => {
      const text =
        change === 'Commented' && count > 1 ? `Commented ${count} times` : change;
      return index === 0 ? text : text.charAt(0).toLowerCase() + text.slice(1);
    });
  const more = people.length - 1;
  const who = `${people[0]}${more > 0 ? ` and ${more} other${more > 1 ? 's' : ''}` : ''}`;
  return `${who}: ${facts.join(', ')}`;
}

/** Who has an item, for telling whether one I never saw was given to me. */
export const isAssignedTo = (item: WorkItem, userId: string): boolean =>
  idOf(item, 'System.AssignedTo') === userId;
