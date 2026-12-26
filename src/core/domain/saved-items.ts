/** Item IDs kept on this device, to get back to them quickly. */
export interface SavedItems {
  pinned: number[];
  /** Last opened first. */
  opened: number[];
}

export const MAX_PINS = 20;
/** More than Search shows, so pinning some of them doesn't empty the list. */
const MAX_OPENED = 30;

/** How many opened items Search lists. */
const SHOWN_OPENED = 5;

const NONE: SavedItems = { pinned: [], opened: [] };

export const savedItemsScope = (organization: string, project: string) =>
  `${organization}::${project}`.toLowerCase();

function parseAll(raw: string | null): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(raw ?? '{}');
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

const ids = (value: unknown): number[] =>
  Array.isArray(value)
    ? [...new Set(value.filter((id): id is number => Number.isInteger(id) && id > 0))]
    : [];

/** One project's saved items. Anything unreadable counts as nothing saved. */
export function parseSavedItems(raw: string | null, scope: string): SavedItems {
  const all = parseAll(raw);
  const saved = Object.hasOwn(all, scope) ? all[scope] : null;
  if (typeof saved !== 'object' || saved === null) return NONE;
  const { pinned, opened } = saved as Record<string, unknown>;
  return { pinned: ids(pinned), opened: ids(opened) };
}

/** The new text to store. Other projects keep theirs. */
export function writeSavedItems(
  raw: string | null,
  scope: string,
  saved: SavedItems,
): string {
  return JSON.stringify({ ...parseAll(raw), [scope]: saved });
}

/** Pins at the end, so the ones already there keep their place. */
export function pinItem(saved: SavedItems, id: number): SavedItems {
  return saved.pinned.includes(id) || saved.pinned.length >= MAX_PINS
    ? saved
    : { ...saved, pinned: [...saved.pinned, id] };
}

export function unpinItems(saved: SavedItems, removed: readonly number[]): SavedItems {
  return { ...saved, pinned: saved.pinned.filter((id) => !removed.includes(id)) };
}

export function markItemOpened(saved: SavedItems, id: number): SavedItems {
  const others = saved.opened.filter((other) => other !== id);
  return { ...saved, opened: [id, ...others].slice(0, MAX_OPENED) };
}

/** The opened items to list under the pins, without repeating a pin. */
export function openedToShow({ pinned, opened }: SavedItems): number[] {
  return opened.filter((id) => !pinned.includes(id)).slice(0, SHOWN_OPENED);
}
