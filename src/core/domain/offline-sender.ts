import { AdoClientError, isRevisionMismatch } from '../types/errors';
import type { WorkItemComment } from '../types/metadata';
import type { JsonPatchOperation, WorkItem } from '../types/work-items';
import {
  commentArrived,
  planChange,
  saveArrived,
  type CommentChange,
  type HoursChange,
  type OfflineChange,
  type StateChange,
} from './offline-queue';

/** Where the queue is kept: IndexedDB on the web. */
export interface OfflineQueueStore {
  list(): Promise<OfflineChange[]>;
  put(changes: OfflineChange[]): Promise<void>;
  remove(ids: string[]): Promise<void>;
}

/** The few requests sending needs. */
export interface OfflineQueueApi {
  getItem(change: OfflineChange): Promise<WorkItem>;
  /** From this revision on, that one included. */
  listRevisions(change: OfflineChange, from: number): Promise<WorkItem[]>;
  /** Must fail when the item isn't at `rev` any more, and never retry by itself. */
  save(
    change: OfflineChange,
    rev: number,
    operations: JsonPatchOperation[],
  ): Promise<void>;
  listComments(change: OfflineChange): Promise<WorkItemComment[]>;
  addComment(change: OfflineChange, html: string): Promise<void>;
}

type Outcome =
  | { kind: 'sent' }
  /** Waits for the person. */
  | { kind: 'ask'; change: OfflineChange }
  /** This one can go later; others needn't wait. */
  | { kind: 'wait'; ms: number }
  /** Nothing can be sent now. */
  | { kind: 'stop' };

export interface SendResult {
  sent: OfflineChange[];
  /** When to try again, if something waits only for time. */
  retryMs: number | null;
}

/** A comment on its way may still land after we look, so look later. */
const COMMENT_SETTLE_MS = 60_000;
const RETRY_MS = 60_000;
const MAX_TRIES = 3;

const statusOf = (error: unknown) =>
  error instanceof AdoClientError ? error.statusCode : null;

/** Azure DevOps answered no, so nothing was saved. Anything else may have been. */
function isRefusal(error: unknown): boolean {
  const status = statusOf(error);
  return status != null && status >= 400 && status < 500 && status !== 408;
}

function afterError(change: OfflineChange, error: unknown): Outcome {
  const status = statusOf(error);
  // Signing in again, or waiting, solves these.
  if (!isRefusal(error) || status === 401 || status === 429) return { kind: 'stop' };
  return {
    kind: 'ask',
    change: {
      ...change,
      status: 'failed',
      message: error instanceof Error ? error.message : 'Azure DevOps refused it.',
    },
  };
}

async function sendFields(
  change: StateChange | HoursChange,
  api: OfflineQueueApi,
  store: OfflineQueueStore,
): Promise<Outcome> {
  let current = change;
  for (let tries = 0; tries < MAX_TRIES; tries += 1) {
    try {
      const latest = await api.getItem(current);
      const rev = latest.rev ?? 0;
      const first = Math.min(...current.attempts.map((attempt) => attempt.rev));
      if (current.attempts.length > 0 && rev > first) {
        const revisions = await api.listRevisions(current, first);
        if (saveArrived(current.attempts, revisions, current.userId))
          return { kind: 'sent' };
      }
      const plan = planChange(current, latest);
      if (plan.kind === 'done') return { kind: 'sent' };
      if (plan.kind === 'conflict')
        return {
          kind: 'ask',
          change: { ...current, status: 'conflict', theirs: plan.theirs },
        };

      const before = current;
      current = {
        ...current,
        attempts: [...current.attempts, { rev, expect: plan.expect }],
      };
      // Written down first: the app can be closed at any moment.
      await store.put([current]);
      try {
        await api.save(current, rev, plan.operations);
        return { kind: 'sent' };
      } catch (error) {
        if (isRefusal(error)) {
          current = before;
          await store.put([current]);
        }
        if (!isRevisionMismatch(error)) throw error;
      }
    } catch (error) {
      return afterError(current, error);
    }
  }
  return { kind: 'wait', ms: RETRY_MS };
}

async function sendComment(
  change: CommentChange,
  api: OfflineQueueApi,
  store: OfflineQueueStore,
  now: number,
): Promise<Outcome> {
  let current = change;
  try {
    const lastTry = Math.max(0, ...change.attempts.map(({ at }) => at));
    const settles = lastTry + COMMENT_SETTLE_MS - now;
    const comments = await api.listComments(change);
    const arrived = commentArrived(change, comments);
    if (arrived === 'yes') return { kind: 'sent' };
    if (settles > 0) return { kind: 'wait', ms: settles };
    if (arrived === 'unsure')
      return { kind: 'ask', change: { ...change, status: 'unsure' } };

    const after = Math.max(0, ...comments.map(({ id }) => id ?? 0));
    // The old tries didn't arrive; what counts from here is this one.
    current = { ...change, attempts: [{ at: now, after }] };
    await store.put([current]);
    await api.addComment(current, current.html);
    return { kind: 'sent' };
  } catch (error) {
    if (isRefusal(error) && current !== change) {
      current = { ...current, attempts: [] };
      await store.put([current]);
    }
    return afterError(current, error);
  }
}

/**
 * Sends what waits, oldest first. An item whose change needs the person keeps
 * its later changes back; other items go on.
 */
export async function sendQueue({
  store,
  api,
  organization,
  userId,
  now = Date.now,
  onSending,
}: {
  store: OfflineQueueStore;
  api: OfflineQueueApi;
  organization: string;
  userId: string;
  now?: () => number;
  /** The change being sent, which can't be cancelled any more. */
  onSending?: (id: string | null) => void;
}): Promise<SendResult> {
  const result: SendResult = { sent: [], retryMs: null };
  const held = new Set<number>();
  const later = (ms: number) => {
    result.retryMs = Math.min(result.retryMs ?? ms, ms);
  };
  const isMine = (change: OfflineChange) =>
    change.organization === organization && change.userId === userId;

  const ids = (await store.list()).filter(isMine).map(({ id }) => id);
  for (const id of ids) {
    onSending?.(id);
    // Read again: it may have been cancelled or changed in the meantime.
    const change = (await store.list()).find((entry) => entry.id === id);
    if (!change || held.has(change.itemId)) continue;
    if (change.status !== 'waiting') {
      held.add(change.itemId);
      continue;
    }
    const outcome =
      change.kind === 'comment'
        ? await sendComment(change, api, store, now())
        : await sendFields(change, api, store);
    if (outcome.kind === 'sent') {
      await store.remove([id]);
      result.sent.push(change);
      continue;
    }
    if (outcome.kind === 'stop') {
      later(RETRY_MS);
      break;
    }
    held.add(change.itemId);
    if (outcome.kind === 'ask') await store.put([outcome.change]);
    else later(outcome.ms);
  }
  onSending?.(null);
  return result;
}
