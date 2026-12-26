import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import { pickDefaultTeam, type TeamSprint } from './default-team';

const NOW = new Date(2026, 11, 26);

const team = (name: string, startDate: string, finishDate: string): TeamSprint => ({
  team: name,
  sprint: {
    name: `${name} sprint`,
    path: `Shop\\${name} sprint`,
    attributes: { startDate, finishDate, timeFrame: 'current' },
  },
});
const running = (name: string) =>
  team(name, '2026-12-22T00:00:00Z', '2027-01-04T00:00:00Z');
const ended = (name: string) =>
  team(name, '2026-10-13T00:00:00Z', '2026-10-26T00:00:00Z');
const inSprint = (name: string, count = 1): WorkItem[] =>
  Array.from({ length: count }, (_, id) => ({
    id,
    fields: { 'System.IterationPath': `Shop\\${name} sprint` },
  }));

describe('pickDefaultTeam', () => {
  it('picks the running sprint with most of my work', () => {
    const teams = [running('A'), running('B'), running('C')];
    const items = [...inSprint('B'), ...inSprint('C', 3)];
    expect(pickDefaultTeam(teams, items, NOW)).toBe('C');
  });

  it('prefers a running sprint over an ended one with more of my work', () => {
    const items = [...inSprint('Old', 9), ...inSprint('New')];
    expect(pickDefaultTeam([ended('Old'), running('New')], items, NOW)).toBe('New');
  });

  it('prefers my last sprint over a running one without my work', () => {
    const teams = [running('Other'), ended('Mine')];
    expect(pickDefaultTeam(teams, inSprint('Mine'), NOW)).toBe('Mine');
  });

  it('falls back to a running sprint, then to the first team', () => {
    expect(pickDefaultTeam([ended('A'), running('B')], [], NOW)).toBe('B');
    const none = [
      { team: 'A', sprint: null },
      { team: 'B', sprint: null },
    ];
    expect(pickDefaultTeam(none, [], NOW)).toBe('A');
    expect(pickDefaultTeam([], [], NOW)).toBe('');
  });
});
