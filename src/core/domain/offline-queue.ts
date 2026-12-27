import type { JsonPatchOperation, WorkItem } from '../types/work-items';
import type { WorkItemComment } from '../types/metadata';
import { planLogWork } from './log-work';
import { htmlToPlainText } from './work-item-edit';
import { fieldNumber, fieldString } from './work-item-fields';

/**
 * Changes made without a connection. Each says what the person meant ("log
 * 1.5 h"), not the final numbers, so it still fits when the item has changed.
 */

const STATE = 'System.State';
const REMAINING_WORK = 'Microsoft.VSTS.Scheduling.RemainingWork';
const COMPLETED_WORK = 'Microsoft.VSTS.Scheduling.CompletedWork';

/** One try at saving fields that may have arrived without us hearing back. */
export interface SaveAttempt {
  /** The item's revision before it. */
  rev: number;
  /** What the fields hold if it arrived. */
  expect: Record<string, string | number>;
}

/** The same for a comment. */
export interface CommentAttempt {
  at: number;
  /** The newest comment before it, or null when that wasn't known. */
  after: number | null;
}

interface ChangeBase {
  id: string;
  organization: string;
  project: string;
  /** Who made it. Nobody else's token may send it. */
  userId: string;
  itemId: number;
  itemTitle: string;
  createdAt: number;
  /**
   * `conflict`: the item changed, `theirs` is what it holds now.
   * `unsure`: a comment that may be there already. `failed`: Azure DevOps refused.
   * All three wait for the person.
   */
  status: 'waiting' | 'conflict' | 'unsure' | 'failed';
  theirs?: string | number | null;
  message?: string;
}

export type StateChange = ChangeBase & {
  kind: 'state';
  /** The state the person saw. */
  from: string;
  to: string;
  attempts: SaveAttempt[];
};

export type HoursChange = ChangeBase & {
  kind: 'hours';
  hours: number;
  /** "Hours left after logging", when the person filled it in, and what they saw. */
  left?: number;
  leftSeen?: number | null;
  attempts: SaveAttempt[];
};

export type CommentChange = ChangeBase & {
  kind: 'comment';
  html: string;
  attempts: CommentAttempt[];
};

export type OfflineChange = StateChange | HoursChange | CommentChange;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** What a screen fills in. The rest is added when it joins the queue. */
export type NewOfflineChange = DistributiveOmit<
  OfflineChange,
  'id' | 'createdAt' | 'status' | 'theirs' | 'message' | 'organization' | 'userId'
>;

/** What to store when a change joins the queue: entries to write and to delete. */
export function addToQueue(
  queue: readonly OfflineChange[],
  change: OfflineChange,
): { put: OfflineChange[]; remove: string[] } {
  if (change.kind !== 'state') return { put: [change], remove: [] };
  const last = queue.findLast(
    (entry): entry is StateChange =>
      entry.kind === 'state' &&
      entry.itemId === change.itemId &&
      entry.userId === change.userId &&
      entry.organization === change.organization,
  );
  if (!last) return { put: [change], remove: [] };
  // It may have arrived, so the new one follows it instead of replacing it.
  if (last.attempts.length > 0)
    return change.to === last.to
      ? { put: [], remove: [] }
      : { put: [{ ...change, from: last.to }], remove: [] };
  // Only the last choice counts, against the state first seen.
  const from = last.status === 'conflict' ? String(last.theirs) : last.from;
  if (change.to === from) return { put: [], remove: [last.id] };
  return {
    put: [{ ...last, from, to: change.to, status: 'waiting', theirs: undefined }],
    remove: [],
  };
}

/** The patch for a change on the latest version, or what stands in the way. */
export function planChange(
  change: StateChange | HoursChange,
  latest: WorkItem,
):
  | { kind: 'done' }
  | { kind: 'conflict'; theirs: string | number | null }
  | { kind: 'save'; operations: JsonPatchOperation[]; expect: SaveAttempt['expect'] } {
  if (change.kind === 'state') {
    const state = fieldString(latest, STATE);
    if (state === change.to) return { kind: 'done' };
    if (state !== change.from) return { kind: 'conflict', theirs: state };
    return {
      kind: 'save',
      operations: [{ op: 'add', path: `/fields/${STATE}`, value: change.to }],
      expect: { [STATE]: change.to },
    };
  }
  const remaining = fieldNumber(latest, REMAINING_WORK);
  // Hours add up whatever happened since. A typed "still left" doesn't.
  if (change.left != null && (remaining ?? 0) !== (change.leftSeen ?? 0))
    return { kind: 'conflict', theirs: remaining };
  const plan = planLogWork(latest, change.hours, change.left);
  return {
    kind: 'save',
    operations: plan.operations,
    expect: { [COMPLETED_WORK]: plan.completed, [REMAINING_WORK]: plan.remaining },
  };
}

/**
 * Whether one of the tries is in the item's history. Every try asks for an
 * exact revision, so it either made the next one or changed nothing.
 */
export function saveArrived(
  attempts: readonly SaveAttempt[],
  revisions: readonly WorkItem[],
  userId: string,
): boolean {
  const ordered = [...revisions].sort((a, b) => (a.rev ?? 0) - (b.rev ?? 0));
  return attempts.some(({ rev, expect }) =>
    ordered.some((revision, index) => {
      const before = ordered[index - 1];
      if (!before || (revision.rev ?? 0) <= rev) return false;
      const author = revision.fields?.['System.ChangedBy'] as { id?: string } | undefined;
      if (author?.id !== userId) return false;
      const holds = (item: WorkItem) =>
        Object.entries(expect).every(([field, value]) => {
          const held = item.fields?.[field];
          // Azure DevOps may turn 0 into empty, and the save still arrived.
          return held === value || (field === REMAINING_WORK && !held && !value);
        });
      return holds(revision) && !holds(before);
    }),
  );
}

const CLOCK_DIFFERENCE_MS = 5 * 60_000;

const sameText = (a: string, b: string) => {
  const plain = (html: string) => htmlToPlainText(html).replace(/\s+/g, ' ').trim();
  return plain(a) === plain(b);
};

/**
 * Whether a comment is there already. Comments can't ask for a revision, so
 * another new comment of mine that reads differently leaves it open.
 */
export function commentArrived(
  change: CommentChange,
  comments: readonly WorkItemComment[],
): 'yes' | 'no' | 'unsure' {
  if (change.attempts.length === 0) return 'no';
  const mine = comments.filter(
    (comment) =>
      comment.createdBy?.id === change.userId &&
      change.attempts.some(({ at, after }) =>
        after == null
          ? Date.parse(comment.createdDate ?? '') >= at - CLOCK_DIFFERENCE_MS
          : (comment.id ?? 0) > after,
      ),
  );
  const reads = ({ text, renderedText }: WorkItemComment) =>
    [text, renderedText].some((html) => html && sameText(html, change.html));
  if (mine.some(reads)) return 'yes';
  return mine.length > 0 ? 'unsure' : 'no';
}

/** The person looked, and wants it sent as it is. */
export function sendAnyway(change: OfflineChange): OfflineChange {
  const waiting = { status: 'waiting', theirs: undefined, message: undefined } as const;
  if (change.status === 'conflict' && change.kind === 'state')
    return { ...change, ...waiting, from: String(change.theirs) };
  if (change.status === 'conflict' && change.kind === 'hours')
    return { ...change, ...waiting, leftSeen: change.theirs as number | null };
  if (change.status === 'unsure' && change.kind === 'comment')
    return { ...change, ...waiting, attempts: [] };
  return { ...change, ...waiting };
}
