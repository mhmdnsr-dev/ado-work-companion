import type { WorkItem } from '../types/work-items';
import { fieldNumber, fieldString } from './work-item-fields';
import { isTaggedBlocked } from './work-item-nudge';
import { startOfDay } from './timesheet';

const COMPLETED_WORK = 'Microsoft.VSTS.Scheduling.CompletedWork';
const REMAINING_WORK = 'Microsoft.VSTS.Scheduling.RemainingWork';

/** What I did on one item in one day. */
export interface StandupEntry {
  item: WorkItem;
  hours: number;
  /** The state I left it in, if I moved it. */
  movedTo: string | null;
  commented: boolean;
  created: boolean;
}

export interface StandupDay {
  day: Date;
  entries: StandupEntry[];
}

const round = (value: number) => Math.round(value * 100) / 100;

function isMine(revision: WorkItem, userId: string): boolean {
  const author = revision.fields?.['System.ChangedBy'];
  return (
    typeof author === 'object' &&
    author !== null &&
    'id' in author &&
    author.id === userId
  );
}

/** My changes to one item, by local day. Revisions come oldest first. */
function changesByDay(
  item: WorkItem,
  revisions: readonly WorkItem[],
  userId: string,
): Map<number, StandupEntry> {
  const days = new Map<number, StandupEntry & { from: string }>();
  revisions.forEach((revision, index) => {
    const before = revisions[index - 1];
    // Without the revision before it, only an item's very first one is a change.
    if ((!before && revision.rev !== 1) || !isMine(revision, userId)) return;
    const key = startOfDay(
      new Date(fieldString(revision, 'System.ChangedDate')),
    ).getTime();
    const state = fieldString(revision, 'System.State');
    const oldState = before ? fieldString(before, 'System.State') : state;
    const entry = days.get(key) ?? {
      item,
      hours: 0,
      movedTo: null,
      commented: false,
      created: false,
      from: oldState,
    };
    entry.hours +=
      (fieldNumber(revision, COMPLETED_WORK) ?? 0) -
      (before ? (fieldNumber(before, COMPLETED_WORK) ?? 0) : 0);
    if (state !== oldState) entry.movedTo = state;
    // Moved and put back again is not news.
    if (entry.movedTo === entry.from) entry.movedTo = null;
    entry.commented ||=
      (fieldNumber(revision, 'System.CommentCount') ?? 0) >
      (before ? (fieldNumber(before, 'System.CommentCount') ?? 0) : 0);
    entry.created ||= !before;
    days.set(key, entry);
  });
  return new Map(
    [...days].map(([key, { from: _from, ...entry }]) => [
      key,
      { ...entry, hours: Math.max(0, round(entry.hours)) },
    ]),
  );
}

/**
 * The last day before today on which I did something. Going by activity skips
 * weekends and holidays, whichever days those are.
 */
export function lastActiveDay(
  histories: ReadonlyArray<{ item: WorkItem; revisions: readonly WorkItem[] }>,
  userId: string,
  now: Date,
): StandupDay | null {
  const today = startOfDay(now).getTime();
  const days = new Map<number, StandupEntry[]>();
  for (const { item, revisions } of histories)
    for (const [day, entry] of changesByDay(item, revisions, userId)) {
      const worthSaying =
        entry.hours > 0 || entry.movedTo || entry.commented || entry.created;
      if (day < today && worthSaying) days.set(day, [...(days.get(day) ?? []), entry]);
    }
  if (days.size === 0) return null;
  const last = Math.max(...days.keys());
  return {
    day: new Date(last),
    entries: days
      .get(last)!
      .sort(
        (a, b) =>
          b.hours - a.hours || Number(Boolean(b.movedTo)) - Number(Boolean(a.movedTo)),
      ),
  };
}

const itemLine = (item: WorkItem, facts: string[]) =>
  `- #${item.id} ${fieldString(item, 'System.Title').trim() || 'Untitled'}` +
  (facts.length > 0 ? `: ${facts.join(', ')}` : '');

function dayLabel(day: Date, now: Date): string {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return startOfDay(day).getTime() === yesterday.getTime()
    ? 'Yesterday'
    : new Intl.DateTimeFormat('en', { weekday: 'long' }).format(day);
}

/** Plain text that pastes well into any chat. */
export function buildStandupText(params: {
  last: StandupDay | null;
  /** Started tasks, or what's next when nothing is started. */
  today: readonly WorkItem[];
  /** All my open tasks, to find the blocked ones. */
  open: readonly WorkItem[];
  now: Date;
}): string {
  const { last, today, open, now } = params;
  const total = round(last?.entries.reduce((sum, entry) => sum + entry.hours, 0) ?? 0);
  const done = (last?.entries ?? []).map((entry) =>
    itemLine(
      entry.item,
      [
        entry.hours > 0 ? `${entry.hours} h` : '',
        entry.created ? 'created' : '',
        entry.movedTo ? `moved to ${entry.movedTo}` : '',
        entry.commented ? 'commented' : '',
      ].filter(Boolean),
    ),
  );
  const blocked = open.filter(isTaggedBlocked);
  const next = today
    .filter((item) => !isTaggedBlocked(item))
    .map((item) => {
      const left = fieldNumber(item, REMAINING_WORK);
      return itemLine(item, left ? [`${round(left)} h left`] : []);
    });

  const section = (title: string, lines: string[], none: string) =>
    [title, ...(lines.length > 0 ? lines : [`- ${none}`])].join('\n');
  return [
    section(
      (last ? dayLabel(last.day, now) : 'Yesterday') + (total > 0 ? ` (${total} h)` : ''),
      done,
      'Nothing recorded',
    ),
    section('Today', next, 'Nothing started yet'),
    section(
      'Blocked',
      blocked.map((item) => itemLine(item, [])),
      'None',
    ),
  ].join('\n\n');
}
