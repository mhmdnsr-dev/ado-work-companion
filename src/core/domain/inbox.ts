import * as z from '../zod';

import type { WorkItemComment } from '../types/metadata';
import type { WorkItem } from '../types/work-items';
import { storyIdOf } from './new-task';
import { htmlToPlainText } from './work-item-edit';
import { fieldString } from './work-item-fields';

export interface InboxEntry {
  item: WorkItem;
  /** The comment to show: the one that needs me, or the latest. */
  comment: WorkItemComment | null;
  /** When it happened, ISO. */
  date: string;
  /** I commented after being mentioned, so it's probably handled. */
  replied: boolean;
  /** Never news: there's no comment to point at, or the last word was mine. */
  quiet: boolean;
}

function mentions(comment: WorkItemComment, userId: string): boolean {
  const id = userId.toLowerCase();
  return (
    (comment.mentions ?? []).some((mention) =>
      [mention.artifactId, mention.targetId].some((value) => value?.toLowerCase() === id),
    ) || Boolean((comment.renderedText || comment.text)?.toLowerCase().includes(id))
  );
}

/**
 * The entry for an item that mentions me: the newest comment naming me, even if
 * others wrote after it. Mentions in a description or an old comment have no
 * comment to show. `comments` are newest first.
 */
export function mentionEntry(
  item: WorkItem,
  comments: readonly WorkItemComment[],
  userId: string,
): InboxEntry {
  const index = comments.findIndex(
    (comment) => comment.createdBy?.id !== userId && mentions(comment, userId),
  );
  const comment = comments[index] ?? null;
  return {
    item,
    comment,
    date: comment?.createdDate ?? fieldString(item, 'System.ChangedDate'),
    replied:
      comment !== null &&
      comments.slice(0, index).some((later) => later.createdBy?.id === userId),
    // Only the item's last change is known then, which may be unrelated or mine.
    quiet: comment === null,
  };
}

/** The entry for an item I follow: its latest comment, dated by its last change. */
export function followedEntry(
  item: WorkItem,
  comments: readonly WorkItemComment[],
  userId: string,
): InboxEntry {
  const author = item.fields?.['System.ChangedBy'];
  return {
    item,
    comment: comments[0] ?? null,
    date: fieldString(item, 'System.ChangedDate'),
    replied: false,
    quiet:
      typeof author === 'object' &&
      author !== null &&
      'id' in author &&
      author.id === userId,
  };
}

export interface InboxFolder {
  /** Null for items whose story isn't known. */
  storyId: number | null;
  entries: InboxEntry[];
}

/** Entries by User Story. The story with the newest entry comes first. */
export function groupInboxByStory(
  entries: readonly InboxEntry[],
  stories: ReadonlyMap<number, WorkItem>,
): InboxFolder[] {
  const folders = new Map<number | null, InboxEntry[]>();
  for (const entry of entries) {
    const id = storyIdOf(entry.item);
    const key = id != null && stories.has(id) ? id : null;
    folders.set(key, [...(folders.get(key) ?? []), entry]);
  }
  return [...folders].map(([storyId, list]) => ({ storyId, entries: list }));
}

/** A comment as one line of plain text. */
export function commentPreview(comment: WorkItemComment): string {
  return htmlToPlainText(comment.renderedText || comment.text || '')
    .replace(/\s+/g, ' ')
    .trim();
}

const inboxSeenSchema = z.object({
  organization: z.string(),
  project: z.string(),
  /** Anything older counts as seen. */
  since: z.string(),
  items: z.record(z.string(), z.string()),
});

/** What this device has already shown. ADO keeps no read state for mentions. */
export type InboxSeen = z.infer<typeof inboxSeenSchema>;

const FIRST_USE_DAYS = 3;
const MAX_REMEMBERED = 200;

export function parseInboxSeen(
  raw: string | null,
  organization: string,
  project: string,
  now: Date,
): InboxSeen {
  try {
    const parsed = inboxSeenSchema.safeParse(JSON.parse(raw ?? 'null'));
    if (
      parsed.success &&
      parsed.data.organization === organization &&
      parsed.data.project === project
    )
      return parsed.data;
  } catch {
    // Unreadable storage: start again below.
  }
  // On first use, last month's mentions shouldn't all light up as new.
  const since = new Date(now);
  since.setDate(since.getDate() - FIRST_USE_DAYS);
  return { organization, project, since: since.toISOString(), items: {} };
}

export function isNewEntry(entry: InboxEntry, seen: InboxSeen): boolean {
  if (entry.replied || entry.quiet) return false;
  const date = Date.parse(entry.date);
  const known = seen.items[String(entry.item.id)];
  return date > Date.parse(seen.since) && (!known || date > Date.parse(known));
}

export function markSeen(seen: InboxSeen, entries: readonly InboxEntry[]): InboxSeen {
  const items = { ...seen.items };
  for (const { item, date } of entries) items[String(item.id)] = date;
  const latest = Object.entries(items)
    .sort(([, a], [, b]) => b.localeCompare(a))
    .slice(0, MAX_REMEMBERED);
  return { ...seen, items: Object.fromEntries(latest) };
}
