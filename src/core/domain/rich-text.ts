import type { WorkItem } from '../types/work-items';
import { htmlToPlainText } from './work-item-edit';
import { buildIdentityMentionHtml, fieldString } from './work-item-fields';

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface CommentMention {
  id: string;
  name: string;
}

/**
 * Turns a typed comment into the HTML ADO stores. Everything typed is escaped,
 * so "a < b" survives. "@Name" becomes a real mention, which notifies the
 * person, only for people picked from the list.
 */
export function buildCommentHtml(
  text: string,
  mentions: readonly CommentMention[],
): string {
  // Longest first, so "@Ann Lee" isn't taken for "@Ann".
  const names = [...mentions].sort((a, b) => b.name.length - a.name.length);
  let html = '';
  let index = 0;
  while (index < text.length) {
    const mention =
      text[index] === '@'
        ? names.find(({ name }) => text.startsWith(name, index + 1))
        : undefined;
    if (mention) {
      html += buildIdentityMentionHtml({
        id: escapeHtml(mention.id),
        displayName: escapeHtml(mention.name),
      });
      index += mention.name.length + 1;
    } else {
      html += text[index] === '\n' ? '<br/>' : escapeHtml(text[index]!);
      index += 1;
    }
  }
  return html;
}

function inlineMarkdown(text: string): string {
  // Code spans first: nothing inside them is formatting.
  return text
    .split(/(`[^`]+`)/)
    .map((part) =>
      /^`[^`]+`$/.test(part)
        ? `<code>${escapeHtml(part.slice(1, -1))}</code>`
        : escapeHtml(part)
            .replace(
              /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
              (_match, label: string, url: string) => `<a href="${url}">${label}</a>`,
            )
            .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
            .replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, '$1<i>$2</i>'),
    )
    .join('');
}

/**
 * The Markdown people actually use in work items: headings, lists, bold,
 * italic, code, and links. Anything else stays readable as typed.
 */
export function markdownToHtml(markdown: string): string {
  const html: string[] = [];
  let list: 'ul' | 'ol' | null = null;
  let code: string[] | null = null;
  const closeList = () => {
    if (list) html.push(`</${list}>`);
    list = null;
  };

  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      if (code) {
        html.push(`<pre>${escapeHtml(code.join('\n'))}</pre>`);
        code = null;
      } else {
        closeList();
        code = [];
      }
      continue;
    }
    if (code) {
      code.push(line);
      continue;
    }
    const heading = /^\s*#{1,6}\s+(.+?)\s*#*$/.exec(line);
    const bullet = /^\s*[-*+]\s+(.+)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    const entry = bullet ?? numbered;
    if (entry) {
      const kind = bullet ? 'ul' : 'ol';
      if (list !== kind) {
        closeList();
        html.push(`<${kind}>`);
        list = kind;
      }
      html.push(`<li>${inlineMarkdown(entry[1]!)}</li>`);
      continue;
    }
    closeList();
    if (heading) html.push(`<h3>${inlineMarkdown(heading[1]!)}</h3>`);
    else if (line.trim()) html.push(`<p>${inlineMarkdown(line)}</p>`);
  }
  closeList();
  if (code) html.push(`<pre>${escapeHtml(code.join('\n'))}</pre>`);
  return html.join('');
}

const LONG_TEXT_FIELDS = [
  { field: 'System.Description', label: 'Description' },
  { field: 'Microsoft.VSTS.TCM.ReproSteps', label: 'Repro steps' },
  { field: 'Microsoft.VSTS.Common.AcceptanceCriteria', label: 'Acceptance criteria' },
] as const;

/** The item's long texts that say something, as HTML. Render through an allowlist. */
export function workItemLongTexts(item: WorkItem): { label: string; html: string }[] {
  return LONG_TEXT_FIELDS.map(({ field, label }) => {
    const value = fieldString(item, field);
    const markdown = item.multilineFieldsFormat?.[field]?.toLowerCase() === 'markdown';
    return { label, html: markdown ? markdownToHtml(value) : value };
  }).filter(
    ({ html }) =>
      /<img\b/i.test(html) || html.replace(/<[^>]*>|&nbsp;|\s/g, '').length > 0,
  );
}

/** The start of the item's first long text, as one line of plain text. */
export function workItemPreview(item: WorkItem): string {
  const first = workItemLongTexts(item)[0];
  if (!first) return '';
  const spaced = first.html.replace(/<\/(h[1-6]|pre|td|tr)>/gi, ' ');
  return htmlToPlainText(spaced).replace(/\s+/g, ' ').trim().slice(0, 400);
}
