import type { IdentityRef } from '@core/types';

const fullName = ({ displayName, uniqueName, id }: IdentityRef) =>
  displayName || uniqueName || id || '';

/**
 * "Me, Lina and Sam". First names, unless two of them share one. One person
 * keeps the full name, and more than three become a number.
 */
export function peopleText(
  people: readonly IdentityRef[],
  myId: string | null,
  me: 'Me' | 'you',
): string {
  if (people.length > 3) return `${people.length} people`;
  const first = (person: IdentityRef) => fullName(person).split(' ')[0]!;
  const names = people
    .filter(({ id }) => id !== myId)
    .map((person) =>
      people.length === 1 ||
      people.some((other) => other !== person && first(other) === first(person))
        ? fullName(person)
        : first(person),
    );
  if (names.length < people.length) names.unshift(me);
  const last = names.pop() ?? '';
  return names.length ? `${names.join(', ')} and ${last}` : last;
}

/** The saved or tapped people, without anyone who left the team. */
export function knownPeople(ids: readonly string[], members: readonly IdentityRef[]) {
  return members.filter(({ id }) => id && ids.includes(id));
}
