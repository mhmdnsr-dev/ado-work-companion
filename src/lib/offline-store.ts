import type { OfflineEntry } from '@core/domain';

/**
 * The saved work, in IndexedDB. It holds what Azure DevOps answered, never the
 * token: that stays in its HttpOnly cookie, which no script can read.
 */

const DATABASE = 'ado-work-companion';
const STORE = 'work';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE, { keyPath: 'hash' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const database = await open();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request ? request.result : undefined);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function readOfflineEntries(): Promise<OfflineEntry[]> {
  return (await run<OfflineEntry[]>('readonly', (store) => store.getAll())) ?? [];
}

export async function saveOfflineEntries(entries: OfflineEntry[]): Promise<void> {
  await run('readwrite', (store) => entries.forEach((entry) => store.put(entry)));
}

export async function deleteOfflineEntries(hashes: string[]): Promise<void> {
  await run('readwrite', (store) => hashes.forEach((hash) => store.delete(hash)));
}

export async function clearOfflineEntries(): Promise<void> {
  await run('readwrite', (store) => void store.clear());
}
