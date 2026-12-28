import type { WorkItemComment } from '../types/metadata';
import { buildCommentHtml, type CommentMention } from './rich-text';

export type CommentFormat = 'html' | 'markdown';

export interface CommentText {
  text: string;
  mentions: CommentMention[];
}

export function commentFormat(comment: WorkItemComment): CommentFormat {
  return comment.format?.toLowerCase() === 'markdown' ? 'markdown' : 'html';
}

const MENTION = /<a\b[^>]*\bdata-vss-mention="version:[\d.]+,([^"]+)"[^>]*>([^<]*)<\/a>/i;
const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** Null when it holds an entity we don't know, so it isn't saved back wrong. */
function decode(html: string): string | null {
  let known = true;
  const text = html.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (_match, name: string) => {
    if (name.startsWith('#')) {
      const hex = name[1]!.toLowerCase() === 'x';
      const code = parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10);
      if (code > 0 && code <= 0x10ffff) return String.fromCodePoint(code);
    }
    const character = NAMED[name.toLowerCase()];
    if (character === undefined) known = false;
    return character ?? '';
  });
  return known ? text : null;
}

/** One name can stand for one person only, or an edit could mention the wrong one. */
function onePerName(mentions: CommentMention[]): CommentMention[] | null {
  const byId = new Map(mentions.map((mention) => [mention.id.toLowerCase(), mention]));
  const people = [...byId.values()];
  const names = new Set(people.map(({ name }) => name));
  return names.size === people.length ? people : null;
}

function fromHtml(html: string): CommentText | null {
  const mentions: CommentMention[] = [];
  const lines: string[] = [];
  let line = '';
  const endLine = () => {
    lines.push(line);
    line = '';
  };
  const parts = html.match(new RegExp(`${MENTION.source}|<[^>]*>|[^<]+`, 'gi')) ?? [];
  // A "<" without its ">" isn't something to guess about.
  if (parts.join('') !== html) return null;
  for (const part of parts) {
    const mention = MENTION.exec(part);
    if (mention) {
      const name = decode(mention[2]!)?.replace(/^@/, '');
      if (!name) return null;
      mentions.push({ id: mention[1]!, name });
      line += `@${name}`;
    } else if (/^<br\s*\/?>$/i.test(part)) endLine();
    else if (/^<\/?div>$/i.test(part)) {
      if (line) endLine();
    } else if (part.startsWith('<')) return null;
    else {
      const text = decode(part.replace(/\r?\n/g, ' '));
      if (text === null) return null;
      line += text;
    }
  }
  if (line) endLine();
  const people = onePerName(mentions);
  return people && { text: lines.join('\n').trim(), mentions: people };
}

function fromMarkdown({ text = '', renderedText = '' }: WorkItemComment) {
  const names = new Map<string, string>();
  for (const [, id, label] of renderedText.matchAll(new RegExp(MENTION.source, 'gi'))) {
    const name = decode(label!)?.replace(/^@/, '');
    if (name) names.set(id!.toLowerCase(), name);
  }
  const mentions: CommentMention[] = [];
  let known = true;
  const typed = text.replace(/@<([\da-f-]{36})>/gi, (match, id: string) => {
    const name = names.get(id.toLowerCase());
    if (!name) {
      known = false;
      return match;
    }
    mentions.push({ id, name });
    return `@${name}`;
  });
  const people = known ? onePerName(mentions) : null;
  return people && { text: typed, mentions: people };
}

/**
 * A saved comment as text for our box, or null when the box can't hold all of
 * it: a table, a picture, a link or bold text would be lost on saving.
 */
export function commentToText(comment: WorkItemComment): CommentText | null {
  const typed =
    commentFormat(comment) === 'markdown'
      ? fromMarkdown(comment)
      : fromHtml(comment.text ?? '');
  return typed?.text.trim() ? typed : null;
}

/** What to save for the text in the box, in the format the comment already has. */
export function textToComment(
  { text, mentions }: CommentText,
  format: CommentFormat,
): string {
  if (format === 'html') return buildCommentHtml(text, mentions);
  // Longest first, so "@Ann Lee" isn't taken for "@Ann".
  const names = [...mentions].sort((a, b) => b.name.length - a.name.length);
  let markdown = '';
  for (let index = 0; index < text.length;) {
    const mention =
      text[index] === '@'
        ? names.find(({ name }) => text.startsWith(name, index + 1))
        : undefined;
    markdown += mention ? `@<${mention.id}>` : text[index];
    index += mention ? mention.name.length + 1 : 1;
  }
  return markdown;
}

/** Changed after it was sent. */
export function isEditedComment({ version }: WorkItemComment): boolean {
  return (version ?? 1) > 1;
}
