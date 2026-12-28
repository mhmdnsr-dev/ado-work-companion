import { describe, expect, it } from 'vitest';

import { assignStoryColors, parseStoryColors, personColor } from './story-colors';

const colorsOf = (list: ReturnType<typeof assignStoryColors>, ids: number[]) =>
  ids.map((id) => new Map(list).get(id));

describe('assignStoryColors', () => {
  it('gives eight stories on screen eight different colours', () => {
    const ids = [10, 20, 30, 40, 50, 60, 70, 80];
    expect(new Set(colorsOf(assignStoryColors([], ids), ids)).size).toBe(8);
  });

  it('keeps a colour once given, whatever else is on screen', () => {
    const first = assignStoryColors([], [10, 20]);
    const later = assignStoryColors(first, [30, 20, 40]);
    expect(colorsOf(later, [10, 20])).toEqual(colorsOf(first, [10, 20]));
  });

  it('returns the same list when every story has a colour', () => {
    const first = assignStoryColors([], [10, 20]);
    expect(assignStoryColors(first, [20, 10])).toBe(first);
  });

  it('avoids the colours on screen, then takes the one given out longest ago', () => {
    const saved = [
      [1, 2],
      [2, 3],
      [3, 1],
      [4, 4],
      [5, 5],
      [6, 6],
      [7, 7],
      [8, 8],
    ] as const;
    // 2 is on screen, so the next longest ago is 3.
    expect(colorsOf(assignStoryColors(saved, [1, 9]), [9])).toEqual([3]);
  });

  it('shares colours evenly past eight stories', () => {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const colors = colorsOf(assignStoryColors([], ids), ids);
    expect(colors[8]).toBe(colors[0]);
    expect(colors[9]).toBe(colors[1]);
  });
});

describe('parseStoryColors', () => {
  it('drops anything it cannot use', () => {
    expect(parseStoryColors(null)).toEqual([]);
    expect(parseStoryColors('not json')).toEqual([]);
    expect(parseStoryColors('[[1,2],[2,9],["a",1],5]')).toEqual([[1, 2]]);
  });
});

describe('personColor', () => {
  it('is steady, in range, and ignores case', () => {
    expect(personColor('Alex Doe')).toBe(personColor(' alex doe'));
    for (const name of ['', 'Ă', 'Sam Peters', 'نور'])
      expect([1, 2, 3, 4, 5, 6, 7, 8]).toContain(personColor(name));
  });
});
