import { hydrate, type Query, type QueryClient } from '@tanstack/react-query';

import { isKeptOffline, isUsableOffline, type OfflineEntry } from '@core/domain';
import {
  clearOfflineEntries,
  deleteOfflineEntries,
  readOfflineEntries,
  saveOfflineEntries,
} from '@/lib/offline-store';

const SAVE_AFTER_MS = 1_000;
/** As long as the app stays open: a train ride is longer than the usual 5 minutes. */
const KEEP_IN_MEMORY_MS = 24 * 60 * 60_000;

/** The saved copy is an extra: the app must work when the browser refuses it. */
function ignoreStorageError(error: unknown) {
  console.warn('Offline copy:', error instanceof Error ? error.message : 'failed');
}

function toEntry(query: Query, organization: string): OfflineEntry {
  const data = query.state.data;
  return {
    hash: query.queryHash,
    key: query.queryKey,
    organization,
    // The record of the request is for debugging, and repeats the answer.
    data:
      data && typeof data === 'object' && 'inspection' in data
        ? { ...data, inspection: undefined }
        : data,
    updatedAt: query.state.dataUpdatedAt,
  };
}

/** Puts the saved work back, and deletes what is too old or not this organization's. */
export async function restoreWork(client: QueryClient, organization: string) {
  try {
    const entries = await readOfflineEntries();
    const usable = entries.filter((entry) =>
      isUsableOffline(entry, organization, Date.now()),
    );
    const gone = entries.filter((entry) => !usable.includes(entry));
    if (gone.length > 0) await deleteOfflineEntries(gone.map(({ hash }) => hash));
    hydrate(
      client,
      {
        mutations: [],
        queries: usable.map(({ hash, key, data, updatedAt }) => ({
          queryHash: hash,
          queryKey: key,
          state: {
            data,
            dataUpdateCount: 1,
            dataUpdatedAt: updatedAt,
            error: null,
            errorUpdateCount: 0,
            errorUpdatedAt: 0,
            fetchFailureCount: 0,
            fetchFailureReason: null,
            fetchMeta: null,
            // Shown at once, and loaded again as soon as there is a connection.
            isInvalidated: true,
            status: 'success',
            fetchStatus: 'idle',
          },
        })),
      },
      { defaultOptions: { queries: { gcTime: KEEP_IN_MEMORY_MS } } },
    );
  } catch (error) {
    ignoreStorageError(error);
  }
}

/** Saves what is loaded now and from now on. Returns how to stop. */
export function keepWork(client: QueryClient, organization: string): () => void {
  const defaults = client.getDefaultOptions();
  client.setDefaultOptions({
    ...defaults,
    queries: { ...defaults.queries, gcTime: KEEP_IN_MEMORY_MS },
  });

  const waiting = new Map<string, Query>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  function save() {
    clearTimeout(timer);
    timer = undefined;
    if (waiting.size === 0) return;
    const entries = [...waiting.values()].map((query) => toEntry(query, organization));
    waiting.clear();
    saveOfflineEntries(entries).catch(ignoreStorageError);
  }

  function add(query: Query) {
    // Keys name the organization, so another one's answers never get this label.
    if (!isKeptOffline(query.queryKey) || !query.queryKey.includes(organization)) return;
    if (query.state.data === undefined) return;
    waiting.set(query.queryHash, query);
    timer ??= setTimeout(save, SAVE_AFTER_MS);
  }

  const cache = client.getQueryCache();
  cache.getAll().forEach(add);
  const unsubscribe = cache.subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'success') add(event.query);
  });
  // Phones stop a hidden app without warning.
  const hidden = () => document.visibilityState === 'hidden' && save();
  document.addEventListener('visibilitychange', hidden);

  return () => {
    unsubscribe();
    document.removeEventListener('visibilitychange', hidden);
    clearTimeout(timer);
    client.setDefaultOptions(defaults);
  };
}

export async function forgetWork(): Promise<void> {
  try {
    await clearOfflineEntries();
  } catch (error) {
    ignoreStorageError(error);
  }
}
