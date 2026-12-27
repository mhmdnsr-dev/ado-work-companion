import type { OfflineChange, OfflineEntry } from '@core/domain';

/**
 * The saved work and the changes waiting to be sent, in IndexedDB. Never the
 * token: that stays in its HttpOnly cookie, which no script can read.
 */

const DATABASE = 'ado-work-companion';
const VERSION = 2;
const WORK = 'work';
const QUEUE = 'queue';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, VERSION);
    request.onupgradeneeded = () => {
      const { result } = request;
      const has = (name: string) => result.objectStoreNames.contains(name);
      if (!has(WORK)) result.createObjectStore(WORK, { keyPath: 'hash' });
      if (!has(QUEUE)) result.createObjectStore(QUEUE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  name: string,
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const database = await open();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(name, mode);
      const request = work(transaction.objectStore(name));
      transaction.oncomplete = () => resolve(request ? request.result : undefined);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function readOfflineEntries(): Promise<OfflineEntry[]> {
  return (await run<OfflineEntry[]>(WORK, 'readonly', (store) => store.getAll())) ?? [];
}

export async function saveOfflineEntries(entries: OfflineEntry[]): Promise<void> {
  await run(WORK, 'readwrite', (store) => entries.forEach((entry) => store.put(entry)));
}

export async function deleteOfflineEntries(hashes: string[]): Promise<void> {
  await run(WORK, 'readwrite', (store) => hashes.forEach((hash) => store.delete(hash)));
}

export async function clearOfflineEntries(): Promise<void> {
  await run(WORK, 'readwrite', (store) => void store.clear());
}

export async function readQueue(): Promise<OfflineChange[]> {
  const changes = await run<OfflineChange[]>(QUEUE, 'readonly', (store) =>
    store.getAll(),
  );
  return (changes ?? []).sort((a, b) => a.createdAt - b.createdAt);
}

export async function saveToQueue(changes: OfflineChange[]): Promise<void> {
  await run(QUEUE, 'readwrite', (store) =>
    changes.forEach((change) => store.put(change)),
  );
}

export async function deleteFromQueue(ids: string[]): Promise<void> {
  await run(QUEUE, 'readwrite', (store) => ids.forEach((id) => store.delete(id)));
}

export async function clearQueue(): Promise<void> {
  await run(QUEUE, 'readwrite', (store) => void store.clear());
}
