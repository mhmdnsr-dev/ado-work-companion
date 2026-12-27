import type { AzureDevOpsApi } from '@core/api';
import {
  addToQueue,
  sendQueue,
  type OfflineChange,
  type OfflineQueueApi,
  type OfflineQueueStore,
  type SendResult,
} from '@core/domain';
import { clearQueue, deleteFromQueue, readQueue, saveToQueue } from '@/lib/offline-store';

/** The changes waiting to be sent, as the screens see them. */
interface Snapshot {
  changes: OfflineChange[];
  /** The one on its way, too late to cancel. */
  sendingId: string | null;
}

const NAME = 'ado-offline-queue';
let snapshot: Snapshot = { changes: [], sendingId: null };
const listeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;

function show(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

/** Reads the queue again, here and in other open tabs. */
async function changed() {
  show({ changes: await readQueue() });
  channel?.postMessage('changed');
}

export function getQueue(): Snapshot {
  return snapshot;
}

export function subscribeToQueue(onChange: () => void): () => void {
  if (listeners.size === 0) {
    const read = () =>
      void readQueue().then(
        (changes) => show({ changes }),
        () => {},
      );
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(NAME);
      channel.onmessage = read;
    }
    read();
  }
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
    if (listeners.size > 0) return;
    channel?.close();
    channel = null;
  };
}

const store: OfflineQueueStore = {
  list: readQueue,
  put: (changes) => saveToQueue(changes).then(changed),
  remove: (ids) => deleteFromQueue(ids).then(changed),
};

let lastTime = 0;

/** Fails when the browser can't store it: then the person must know. */
export async function queueChange(
  change: Omit<OfflineChange, 'id' | 'createdAt' | 'status'>,
): Promise<string> {
  // Several at once keep their order.
  lastTime = Math.max(Date.now(), lastTime + 1);
  const added = {
    ...change,
    id: crypto.randomUUID(),
    createdAt: lastTime,
    status: 'waiting',
  } as OfflineChange;
  const { put, remove } = addToQueue(await readQueue(), added);
  if (remove.length > 0) await store.remove(remove);
  if (put.length > 0) await store.put(put);
  return put[0]?.id ?? '';
}

export const replaceChange = (change: OfflineChange) => store.put([change]);
export const cancelChange = (id: string) => store.remove([id]);
export const forgetQueue = () => clearQueue().then(changed);

function queueApi(api: AzureDevOpsApi): OfflineQueueApi {
  const of = ({ itemId, project }: OfflineChange) => ({ id: itemId, project });
  return {
    getItem: async (change) => (await api.getWorkItem(of(change))).data,
    listRevisions: async (change, from) =>
      (
        await api.listWorkItemRevisions({
          ...of(change),
          skip: Math.max(0, from - 1),
          top: 200,
        })
      ).data,
    save: async (change, rev, operations) => {
      await api.updateWorkItem({
        ...of(change),
        operations: [{ op: 'test', path: '/rev', value: rev }, ...operations],
      });
    },
    listComments: async (change) =>
      (await api.listWorkItemComments({ ...of(change), top: 50 })).data,
    addComment: async (change, text) => {
      await api.addWorkItemComment({ ...of(change), text });
    },
  };
}

let running: Promise<SendResult> | null = null;
let next: Promise<SendResult> | null = null;

/**
 * Sends what waits. One run at a time, in all tabs together: never twice. Asked
 * during a run, it goes again afterwards, for what was added in the meantime.
 */
export function sendNow(
  api: AzureDevOpsApi,
  organization: string,
  userId: string,
): Promise<SendResult> {
  const send = () =>
    sendQueue({
      store,
      api: queueApi(api),
      organization,
      userId,
      onSending: (sendingId) => show({ sendingId }),
    });
  const start = () => {
    next = null;
    running = Promise.resolve(
      'locks' in navigator ? navigator.locks.request(NAME, send) : send(),
    ).finally(() => {
      running = null;
      show({ sendingId: null });
    });
    return running;
  };
  if (!running) return start();
  next ??= running.then(start, start);
  return next;
}
