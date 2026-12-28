import type { WorkItem } from '../types/work-items';

function isPlainObject(value: object): value is Record<string, unknown> {
  const prototype = Object.getPrototypeOf(value) as unknown;
  return prototype === Object.prototype || prototype === null;
}

/**
 * Loaded data with a newer copy of one item in it, wherever the item is: in a
 * list, in a Map of User Stories, or inside an entry. Data without the item, or
 * with a copy that is at least as new, comes back as the same object.
 */
export function placeItem<T>(data: T, item: WorkItem): T {
  return place(data, item) as T;
}

function place(value: unknown, item: WorkItem): unknown {
  if (typeof value !== 'object' || value === null) return value;
  if (Array.isArray(value)) {
    const next = value.map((entry) => place(entry, item));
    return next.some((entry, index) => entry !== value[index]) ? next : value;
  }
  if (value instanceof Map) {
    const next = new Map([...value].map(([key, entry]) => [key, place(entry, item)]));
    return [...next].some(([key, entry]) => entry !== value.get(key)) ? next : value;
  }
  if (!isPlainObject(value)) return value;
  if ('id' in value && value.fields && typeof value.fields === 'object') {
    const old = value as WorkItem;
    if (old.id !== item.id || (old.rev ?? 0) >= (item.rev ?? 0)) return value;
    // The answer to a save has no links in it, and a save of fields changes none.
    return { ...old, ...item, relations: item.relations ?? old.relations };
  }
  const next = Object.entries(value).map(([key, entry]) => [key, place(entry, item)]);
  return next.some(([key, entry]) => entry !== value[key as string])
    ? Object.fromEntries(next)
    : value;
}
