import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';
import { ALEX } from './support/mock-data';

const BLAIR = { id: 'user-2', displayName: 'Blair Smith' };
const MENTION = '<a href="#" data-vss-mention="version:2.0,user-2">@Blair Smith</a>';

test.use({ viewport: { width: 360, height: 800 } });

async function open(page: Page, text: string, format?: string) {
  const store = await installAdoMocks(page);
  store[101]!.comments = [
    { id: 7, text: 'On staging?', createdBy: BLAIR, createdDate: '2026-01-05' },
    {
      id: 8,
      text,
      format,
      createdBy: ALEX,
      createdDate: '2026-01-05',
      reactions: { like: [BLAIR] },
    },
  ];
  await configureMockConnection(page);
  await page.goto('/search?item=101');
  await expect(page.getByText('On staging?')).toBeVisible({ timeout: 20_000 });
  const mine = () => store[101]!.comments!.find(({ id }) => id === 8);
  const menu = page.getByRole('button', { name: 'Edit or delete your comment' });
  return { mine, menu };
}

test('edits my comment, keeps its mention, and undoes it', async ({ page }) => {
  const before = `${MENTION} it is on stagign`;
  const { mine, menu } = await open(page, before);
  // Only mine has the menu.
  await expect(menu).toHaveCount(1);
  await page.getByLabel('Comment on this task').fill('Half a thought');

  await menu.click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Edit your comment' });
  const box = sheet.getByLabel('Your comment', { exact: true });
  await expect(box).toBeFocused();
  await expect(box).toHaveValue('@Blair Smith it is on stagign');
  const save = sheet.getByRole('button', { name: 'Save comment' });
  await expect(save).toBeDisabled();
  await box.fill('@Blair Smith it is on staging');
  await save.click();

  await expect(page.getByText('Comment changed', { exact: true })).toBeVisible();
  await expect(sheet).toHaveCount(0);
  expect(mine()!.text).toBe(`${MENTION} it is on staging`);
  await expect(page.getByText(/, edited$/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Like, 1' })).toBeVisible();
  // The new comment I was writing is still there.
  await expect(page.getByLabel('Comment on this task')).toHaveValue('Half a thought');

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Comment changed back')).toBeVisible();
  expect(mine()!.text).toBe(before);
});

test('asks before losing an edit, and keeps it when saving fails', async ({ page }) => {
  const { mine, menu } = await open(page, 'It is there');
  await menu.click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  const box = page.getByLabel('Your comment', { exact: true });
  await box.fill('It is here');

  await page.route(/\/comments\/8\?/, (route) =>
    route.fulfill({ status: 403, json: { message: 'Not allowed' } }),
  );
  await page.getByRole('button', { name: 'Save comment' }).click();
  await expect(page.locator('[data-sonner-toast]')).toBeVisible();
  await expect(box).toHaveValue('It is here');

  await page.keyboard.press('Escape');
  const keep = page.getByRole('button', { name: 'Keep editing' });
  await keep.click();
  await expect(keep).toHaveCount(0);
  await expect(box).toHaveValue('It is here');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(box).toHaveCount(0);
  await expect(page.getByLabel('Comment on this task')).toBeVisible();
  expect(mine()!.text).toBe('It is there');
});

test('deletes my comment after asking', async ({ page }) => {
  const { mine, menu } = await open(page, 'Wrong task');
  await menu.click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  const question = page.getByRole('dialog', { name: 'Delete your comment?' });
  await question.getByRole('button', { name: 'Cancel' }).click();
  await expect(question).toHaveCount(0);
  expect(mine()).toBeDefined();

  await menu.click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await question.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Comment deleted')).toBeVisible();
  await expect(page.getByText('Wrong task')).toHaveCount(0);
  await expect(page.getByText('On staging?')).toBeVisible();
  expect(mine()).toBeUndefined();
});

test('links to the site for a comment the box can’t hold', async ({ page }) => {
  const { menu } = await open(page, '<table><tr><td>Case 1</td></tr></table>');
  await menu.click();
  await expect(page.getByRole('menuitem', { name: 'Edit', exact: true })).toHaveCount(0);
  await expect(
    page.getByRole('menuitem', { name: 'Edit in Azure DevOps' }),
  ).toHaveAttribute('href', /_workitems\/edit\/101$/);
});

test('saves a Markdown comment as Markdown', async ({ page }) => {
  const { mine, menu } = await open(page, '**Dnoe**', 'markdown');
  const sent = page.waitForRequest((request) => request.method() === 'PATCH');
  await menu.click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  const box = page.getByLabel('Your comment', { exact: true });
  await expect(box).toHaveValue('**Dnoe**');
  await box.fill('**Done**');
  await page.getByRole('button', { name: 'Save comment' }).click();
  expect((await sent).url()).toContain('format=markdown');
  await expect(page.getByText('Comment changed', { exact: true })).toBeVisible();
  expect(mine()!.text).toBe('**Done**');
});
