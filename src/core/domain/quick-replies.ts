import type { CommentText } from './comment-edit';

/** What everyone starts with, until they change the list. */
export const FIRST_REPLIES: readonly string[] = [
  'Ready to test',
  'I need more details, please.',
];
export const MAX_REPLIES = 20;
export const MAX_REPLY_LENGTH = 500;

const same = (one: string, other: string) =>
  one.replace(/\s+/g, ' ').toLowerCase() === other.replace(/\s+/g, ' ').toLowerCase();

/** The saved list. An empty one stays empty; an unreadable one starts again. */
export function parseQuickReplies(raw: string | null): string[] {
  let saved: unknown = null;
  try {
    saved = JSON.parse(raw ?? 'null');
  } catch {
    // Starts again below.
  }
  if (!Array.isArray(saved)) return [...FIRST_REPLIES];
  const replies = saved.filter(
    (reply): reply is string => typeof reply === 'string' && reply.trim() !== '',
  );
  return [...new Set(replies)];
}

/** Why a reply can't be saved, or null. `before` is the one being changed. */
export function replyProblem(
  replies: readonly string[],
  text: string,
  before: string | null = null,
): 'empty' | 'long' | 'same' | 'full' | null {
  const reply = text.trim();
  if (!reply) return 'empty';
  if (reply.length > MAX_REPLY_LENGTH) return 'long';
  if (replies.some((other) => other !== before && same(other, reply))) return 'same';
  return before === null && replies.length >= MAX_REPLIES ? 'full' : null;
}

/** In place of `before`, or at the end. */
export function withReply(
  replies: readonly string[],
  text: string,
  before: string | null = null,
): string[] {
  const reply = text.trim();
  return before !== null && replies.includes(before)
    ? replies.map((other) => (other === before ? reply : other))
    : [...replies, reply];
}

export function moveReplyUp(replies: readonly string[], reply: string): string[] {
  const index = replies.indexOf(reply);
  if (index < 1) return [...replies];
  return replies.toSpliced(index - 1, 2, reply, replies[index - 1]!);
}

/** The text without the people it names: a quick reply is for anyone. */
export function withoutMentions({ text, mentions }: CommentText): string {
  // Longest first, so "@Ann Lee" isn't taken for "@Ann".
  const names = mentions.map(({ name }) => name).sort((a, b) => b.length - a.length);
  return names
    .reduce((rest, name) => rest.replaceAll(`@${name}`, ''), text)
    .replace(/[^\S\n]{2,}/g, ' ')
    .replace(/^[\s,:]+|\s+$/g, '');
}
