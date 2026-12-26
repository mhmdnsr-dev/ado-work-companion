import { describe, expect, it } from 'vitest';

import {
  markItemOpened,
  MAX_PINS,
  openedToShow,
  parseSavedItems,
  pinItem,
  savedItemsScope,
  unpinItems,
  writeSavedItems,
} from './saved-items';

const SHOP = savedItemsScope('Contoso', 'Shop');
const NONE = { pinned: [], opened: [] };

describe('saved items', () => {
  it('keeps each project apart', () => {
    const shop = { pinned: [3], opened: [4] };
    const other = { pinned: [9], opened: [] };
    const raw = writeSavedItems(writeSavedItems(null, SHOP, shop), 'other', other);
    expect(parseSavedItems(raw, savedItemsScope('contoso', 'shop'))).toEqual(shop);
    expect(parseSavedItems(raw, 'other')).toEqual(other);
    expect(parseSavedItems(raw, 'new')).toEqual(NONE);
  });

  it('survives stored text it cannot use', () => {
    for (const raw of [null, 'not json', '[]', 'null', `{"${SHOP}":5}`])
      expect(parseSavedItems(raw, SHOP)).toEqual(NONE);
    expect(
      parseSavedItems(`{"${SHOP}":{"pinned":[1,"2",-3,1,4.5],"opened":7}}`, SHOP),
    ).toEqual({ pinned: [1], opened: [] });
    expect(parseSavedItems(writeSavedItems('broken', SHOP, NONE), SHOP)).toEqual(NONE);
  });

  it('pins in order, once each, up to the limit', () => {
    const two = pinItem(pinItem(NONE, 1), 2);
    expect(two.pinned).toEqual([1, 2]);
    expect(pinItem(two, 1)).toBe(two);
    expect(unpinItems(two, [1]).pinned).toEqual([2]);
    const full = {
      pinned: Array.from({ length: MAX_PINS }, (_, i) => i + 1),
      opened: [],
    };
    expect(pinItem(full, 99)).toBe(full);
  });

  it('puts the item opened last first, and forgets the oldest', () => {
    let saved = markItemOpened(markItemOpened(markItemOpened(NONE, 1), 2), 1);
    expect(saved.opened).toEqual([1, 2]);
    for (let id = 10; id < 60; id += 1) saved = markItemOpened(saved, id);
    expect(saved.opened).toHaveLength(30);
    expect(saved.opened[0]).toBe(59);
    expect(openedToShow(pinItem(saved, 58))).toEqual([59, 57, 56, 55, 54]);
  });
});
