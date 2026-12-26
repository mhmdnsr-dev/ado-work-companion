import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import {
  buildWorkItemEditPatches,
  findPatchConflicts,
  hasRichDescription,
  htmlToPlainText,
  workItemFormValues,
} from './work-item-edit';

const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';

function item(fields: Record<string, unknown> = {}, rest: Partial<WorkItem> = {}) {
  return {
    id: 7,
    rev: 3,
    fields: {
      'System.Title': 'Fix checkout',
      'System.Description': '<h2>Steps</h2><ul><li>Open <b>cart</b></li></ul>',
      'System.State': 'Active',
      'System.AssignedTo': { displayName: 'Alex', uniqueName: 'alex@example.com' },
      'System.AreaPath': 'Shop',
      'System.IterationPath': 'Shop\\Sprint 1',
      [REMAINING]: 4,
      ...fields,
    },
    ...rest,
  } satisfies WorkItem;
}

describe('buildWorkItemEditPatches', () => {
  it('sends nothing when nothing changed', () => {
    expect(buildWorkItemEditPatches(item(), workItemFormValues(item()))).toEqual([]);
  });

  it('leaves a formatted description alone when another field changes', () => {
    const values = { ...workItemFormValues(item()), title: 'Fix the checkout' };
    expect(buildWorkItemEditPatches(item(), values)).toEqual([
      { op: 'add', path: '/fields/System.Title', value: 'Fix the checkout' },
    ]);
  });

  it('keeps line breaks and escapes markup in an edited description', () => {
    const values = { ...workItemFormValues(item()), description: 'a < b\nnext' };
    expect(buildWorkItemEditPatches(item(), values)).toEqual([
      { op: 'add', path: '/fields/System.Description', value: 'a &lt; b<br>next' },
    ]);
  });

  it('saves a Markdown description as Markdown', () => {
    const markdown = item(
      { 'System.Description': '**Old** <note>' },
      { multilineFieldsFormat: { 'System.Description': 'Markdown' } },
    );
    expect(workItemFormValues(markdown).description).toBe('**Old** <note>');
    const values = { ...workItemFormValues(markdown), description: '**New**\nline' };
    expect(buildWorkItemEditPatches(markdown, values)).toEqual([
      { op: 'add', path: '/fields/System.Description', value: '**New**\nline' },
    ]);
  });

  it('clears hours and the assignee with remove', () => {
    const values = { ...workItemFormValues(item()), remainingWork: '', assignee: '' };
    expect(buildWorkItemEditPatches(item(), values)).toEqual([
      { op: 'remove', path: '/fields/System.AssignedTo' },
      { op: 'remove', path: `/fields/${REMAINING}` },
    ]);
  });
});

describe('hasRichDescription', () => {
  it('ignores plain paragraphs and line breaks', () => {
    expect(hasRichDescription(item())).toBe(true);
    expect(
      hasRichDescription(item({ 'System.Description': '<div>One<br>two</div>' })),
    ).toBe(false);
  });
});

describe('htmlToPlainText', () => {
  it('decodes entities once', () => {
    expect(htmlToPlainText('<p>&amp;lt; &lt;b&gt;</p>')).toBe('&lt; <b>');
  });
});

describe('findPatchConflicts', () => {
  const log = [{ op: 'add' as const, path: `/fields/${REMAINING}`, value: 2 }];

  it('ignores changes to fields the patch does not write', () => {
    expect(findPatchConflicts(item(), item({ 'System.Title': 'New' }), log)).toEqual([]);
  });

  it('reports a written field that changed on the server', () => {
    expect(findPatchConflicts(item(), item({ [REMAINING]: 1 }), log)).toEqual([
      REMAINING,
    ]);
  });

  it('protects links that are removed by position', () => {
    const link = (id: number) => ({ rel: 'AttachedFile', url: `https://x/${id}` });
    const remove = [{ op: 'remove' as const, path: '/relations/0' }];
    expect(
      findPatchConflicts(
        item({}, { relations: [link(1)] }),
        item({}, { relations: [link(2), link(1)] }),
        remove,
      ),
    ).toEqual(['relations']);
  });
});
