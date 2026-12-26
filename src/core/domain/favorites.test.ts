import { describe, expect, it } from 'vitest';

import type { StorageAdapter } from '../ports/storage';
import { STORAGE_KEYS } from '../constants/storage-keys';
import { loadFavorites } from './favorites';

function storageWithFavorites(value: string | null): StorageAdapter {
  return {
    getItem: async (key) => (key === STORAGE_KEYS.FAVORITES ? value : null),
    setItem: async () => undefined,
    removeItem: async () => undefined,
  };
}

describe('loadFavorites', () => {
  it('uses focused defaults when no favorites are stored', async () => {
    await expect(loadFavorites(storageWithFavorites(null))).resolves.toEqual([
      'my-work',
      'inbox',
      'search',
      'sprint',
    ]);
  });

  it('drops unknown IDs and moves old favorites to their new screens', async () => {
    const stored = JSON.stringify(['work-items', 'unknown-section', 'help', 'dashboard']);
    await expect(loadFavorites(storageWithFavorites(stored))).resolves.toEqual([
      'my-work',
      'help',
      'sprint',
    ]);
  });

  it('falls back to defaults for malformed storage', async () => {
    await expect(loadFavorites(storageWithFavorites('{broken'))).resolves.toEqual([
      'my-work',
      'inbox',
      'search',
      'sprint',
    ]);
  });
});
