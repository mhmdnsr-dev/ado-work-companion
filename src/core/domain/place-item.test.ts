import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import { placeItem } from './place-item';

const item = (id: number, rev: number, state = 'New', links = 1): WorkItem => ({
  id,
  rev,
  fields: { 'System.State': state },
  relations: Array.from({ length: links }, () => ({ rel: 'x', url: 'y' })),
});
const saved: WorkItem = { id: 1, rev: 3, fields: { 'System.State': 'Active' } };

describe('placeItem', () => {
  it('replaces the item in lists, maps and entries, and keeps its links', () => {
    const other = item(2, 1);
    const data = {
      items: [item(1, 2), other],
      parents: new Map([[1, item(1, 2)]]),
      entries: [{ hours: 2, item: item(1, 2) }],
    };
    const next = placeItem(data, saved);
    for (const placed of [next.items[0], next.parents.get(1), next.entries[0]!.item]) {
      expect(placed).toMatchObject(saved);
      expect(placed!.relations).toHaveLength(1);
    }
    expect(next.items[1]).toBe(other);
    expect(data.items[0]!.rev).toBe(2);
  });

  it('drops a field the save emptied', () => {
    const before: WorkItem = { id: 1, rev: 2, fields: { Hours: 2 } };
    expect(placeItem([before], saved)[0]!.fields).toEqual(saved.fields);
  });

  it('returns the same object when nothing in it is older', () => {
    for (const data of [[item(2, 1)], [item(1, 3)], [item(1, 4)], null, 'text'])
      expect(placeItem(data, saved)).toBe(data);
  });
});
