import { describe, expect, it } from 'vitest';

import { mapLimited } from './map-limited';

describe('mapLimited', () => {
  it('keeps the order, and never runs more than the limit', async () => {
    let running = 0;
    let most = 0;
    const result = await mapLimited([30, 5, 20, 1, 10], 2, async (wait) => {
      most = Math.max(most, ++running);
      await new Promise((resolve) => setTimeout(resolve, wait));
      running -= 1;
      return wait * 2;
    });
    expect(result).toEqual([60, 10, 40, 2, 20]);
    expect(most).toBe(2);
  });

  it('fails when one fails', async () => {
    await expect(
      mapLimited([1, 2], 2, (item) =>
        item === 2 ? Promise.reject(new Error('no')) : Promise.resolve(item),
      ),
    ).rejects.toThrow('no');
  });
});
