import { describe, expect, it } from 'vitest';

import {
  commentFormat,
  commentToText,
  isEditedComment,
  textToComment,
} from './comment-edit';
import { buildCommentHtml } from './rich-text';

const LINA = { id: '11111111-aaaa-4aaa-8aaa-111111111111', name: 'Lina Haddad' };
const html = (text: string) => commentToText({ text });

describe('commentToText', () => {
  it.each(['if a < b\nthen "stop" & go', '@Lina Haddad ready\n\nSee you'])(
    'gives back what our own box saved: %s',
    (text) => {
      const saved = buildCommentHtml(text, [LINA]);
      const typed = html(saved);
      expect(typed?.text).toBe(text);
      expect(textToComment(typed!, 'html')).toBe(saved);
    },
  );

  it('reads the lines of the box on the site', () => {
    expect(
      html('<div>One</div><div><br></div><div>Two&nbsp;&#39;2&#39;<br></div>'),
    ).toEqual({ text: "One\n\nTwo '2'", mentions: [] });
  });

  it.each([
    '<b>Bold</b>',
    '<img src="x">',
    '<a href="https://example.com">link</a>',
    '<table><tr><td>1</td></tr></table>',
    '<div style="color:red">Red</div>',
    'Five &euro;',
    'a < b',
    '',
  ])('leaves alone what the box would lose: %s', (text) => {
    expect(html(text)).toBeNull();
  });

  it('refuses two people with one name', () => {
    const other = { ...LINA, id: '22222222-aaaa-4aaa-8aaa-222222222222' };
    expect(
      html(
        buildCommentHtml('@Lina Haddad', [LINA]) +
          buildCommentHtml('@Lina Haddad', [other]),
      ),
    ).toBeNull();
  });

  it('keeps Markdown as written, with names for the people in it', () => {
    const comment = {
      format: 'markdown',
      text: `**Done** @<${LINA.id}>\n\n| a |\n|---|`,
      renderedText: buildCommentHtml('@Lina Haddad', [LINA]),
    };
    const typed = commentToText(comment)!;
    expect(typed.text).toBe('**Done** @Lina Haddad\n\n| a |\n|---|');
    expect(textToComment(typed, commentFormat(comment))).toBe(comment.text);
    expect(commentToText({ ...comment, renderedText: '' })).toBeNull();
  });
});

it('knows an edited comment by its version', () => {
  expect([{}, { version: 1 }, { version: 2 }].map(isEditedComment)).toEqual([
    false,
    false,
    true,
  ]);
});
