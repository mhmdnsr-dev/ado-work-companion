import { describe, expect, it } from 'vitest';

import { knownPeople, peopleText } from './sprint-people';

const alex = { id: 'a', displayName: 'Alex Doe' };
const lina = { id: 'l', displayName: 'Lina Haddad' };
const sam = { id: 's', displayName: 'Sam Peters' };
const otherSam = { id: 'o', displayName: 'Sam Adel' };

describe('peopleText', () => {
  it('names up to three people, me first', () => {
    expect(peopleText([lina, sam, alex], 'a', 'Me')).toBe('Me, Lina and Sam');
    expect(peopleText([lina, alex], 'a', 'you')).toBe('you and Lina');
    expect(peopleText([lina], 'a', 'Me')).toBe('Lina Haddad');
    expect(peopleText([], 'a', 'Me')).toBe('');
  });

  it('writes the whole name when two share the first one', () => {
    expect(peopleText([lina, sam, otherSam], 'a', 'Me')).toBe(
      'Lina, Sam Peters and Sam Adel',
    );
  });

  it('counts a larger group', () => {
    expect(peopleText([alex, lina, sam, otherSam], 'a', 'Me')).toBe('4 people');
  });
});

describe('knownPeople', () => {
  it('leaves out who is no longer on the team', () => {
    expect(knownPeople(['s', 'gone'], [alex, sam])).toEqual([sam]);
  });
});
