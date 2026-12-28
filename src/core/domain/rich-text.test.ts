import { describe, expect, it } from 'vitest';

import {
  buildCommentHtml,
  markdownToHtml,
  workItemLongTexts,
  workItemPreview,
} from './rich-text';

describe('buildCommentHtml', () => {
  const ann = { id: 'id-1', name: 'Ann' };
  const annLee = { id: 'id-2', name: 'Ann Lee' };

  it('escapes what was typed and keeps line breaks', () => {
    expect(buildCommentHtml('if a < b & c\n<script>', [])).toBe(
      'if a &lt; b &amp; c<br/>&lt;script&gt;',
    );
  });

  it('mentions picked people only, longest name first', () => {
    const html = buildCommentHtml('@Ann Lee and @Ann, not @Bob', [ann, annLee]);
    expect(html).toBe(
      '<a href="#" data-vss-mention="version:2.0,id-2">@Ann Lee</a> and ' +
        '<a href="#" data-vss-mention="version:2.0,id-1">@Ann</a>, not @Bob',
    );
  });

  it('escapes names from the directory', () => {
    expect(buildCommentHtml('@<b>', [{ id: 'x"', name: '<b>' }])).toBe(
      '<a href="#" data-vss-mention="version:2.0,x&quot;">@&lt;b&gt;</a>',
    );
  });
});

describe('markdownToHtml', () => {
  it('handles headings, lists, and inline formatting', () => {
    expect(
      markdownToHtml('## Goal\nShow **date**\n- one\n- `a*b*`\n1. first\n\nEnd *now*'),
    ).toBe(
      '<h3>Goal</h3><p>Show <b>date</b></p><ul><li>one</li><li><code>a*b*</code></li></ul>' +
        '<ol><li>first</li></ol><p>End <i>now</i></p>',
    );
  });

  it('never lets markup or script links through', () => {
    expect(markdownToHtml('<img src=x onerror=1> [x](javascript:alert)')).toBe(
      '<p>&lt;img src=x onerror=1&gt; [x](javascript:alert)</p>',
    );
  });

  it('keeps code blocks as typed, even unclosed', () => {
    expect(markdownToHtml('```\n- <a>\n')).toBe('<pre>- &lt;a&gt;\n</pre>');
  });

  it('leaves names with stars and underscores alone', () => {
    expect(markdownToHtml('2*3*4 my_var_name')).toBe('<p>2*3*4 my_var_name</p>');
  });
});

describe('workItemLongTexts', () => {
  it('skips empty markup and reads Markdown fields', () => {
    expect(
      workItemLongTexts({
        fields: {
          'System.Description': '<div><br></div>',
          'Microsoft.VSTS.TCM.ReproSteps': '- open',
          'Microsoft.VSTS.Common.AcceptanceCriteria': '<ul><li>ok</li></ul>',
        },
        multilineFieldsFormat: { 'Microsoft.VSTS.TCM.ReproSteps': 'markdown' },
      }),
    ).toEqual([
      { label: 'Repro steps', html: '<ul><li>open</li></ul>' },
      { label: 'Acceptance criteria', html: '<ul><li>ok</li></ul>' },
    ]);
  });
});

describe('workItemPreview', () => {
  const preview = (html: string, field = 'System.Description') =>
    workItemPreview({ id: 1, fields: { [field]: html } });

  it('puts the text on one line, without its formatting', () => {
    expect(preview('<h2>Goal</h2><p>Show a &lt; b.</p><ul><li>One</li></ul>')).toBe(
      'Goal Show a < b. One',
    );
  });

  it('uses the repro steps of a bug without a description', () => {
    expect(preview('<p>Open the page</p>', 'Microsoft.VSTS.TCM.ReproSteps')).toBe(
      'Open the page',
    );
  });

  it('is empty when there is nothing to read', () => {
    expect(preview('<div>&nbsp;</div>')).toBe('');
    expect(preview('<img src="a.png">')).toBe('');
  });
});
