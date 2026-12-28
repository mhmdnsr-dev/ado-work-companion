/** Story colours are numbered; the theme decides what each one looks like. */
export const STORY_COLOR_COUNT = 8;
/** Plenty, so a few searches never change the colours of my own stories. */
const MAX_REMEMBERED = 1000;

/** Story ID and its colour, 1 to 8. The latest assigned is last. */
export type StoryColors = readonly (readonly [id: number, color: number])[];

export function parseStoryColors(raw: string | null): StoryColors {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is [number, number] =>
        Array.isArray(entry) &&
        Number.isInteger(entry[0]) &&
        Number.isInteger(entry[1]) &&
        entry[1] >= 1 &&
        entry[1] <= STORY_COLOR_COUNT,
    );
  } catch {
    return [];
  }
}

/**
 * Gives each story on screen a colour and keeps it from then on. A new story
 * gets the colour fewest others on screen have, and of those the one given out
 * longest ago: picking by ID alone would often match two neighbours. Returns the
 * same list when nothing is new.
 */
export function assignStoryColors(saved: StoryColors, ids: readonly number[]) {
  const colors = new Map(saved);
  const missing = [...new Set(ids)].filter((id) => !colors.has(id));
  if (missing.length === 0) return saved;

  const onScreen = [...new Set(ids)].flatMap((id) => colors.get(id) ?? []);
  const next = [...saved];
  for (const id of missing) {
    const order = next.map(([, color]) => color);
    const [color] = Array.from({ length: STORY_COLOR_COUNT }, (_, i) => i + 1).sort(
      (a, b) =>
        onScreen.filter((c) => c === a).length - onScreen.filter((c) => c === b).length ||
        order.lastIndexOf(a) - order.lastIndexOf(b),
    );
    onScreen.push(color!);
    next.push([id, color!]);
  }
  return next.slice(-MAX_REMEMBERED);
}

/** The same colour for a person everywhere, on every device. */
export function personColor(name: string): number {
  let hash = 0;
  for (const char of name.trim().toLowerCase())
    hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return (hash % STORY_COLOR_COUNT) + 1;
}
