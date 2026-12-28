import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';
import { ALEX } from './support/mock-data';

test.use({ viewport: { width: 360, height: 800 } });

const BLAIR = { id: 'user-2', displayName: 'Blair Smith' };
const LONG = 'Deployed to staging, please test it with the sponsored flights too.';

async function open(page: Page, path: string) {
  const store = await installAdoMocks(page);
  store[101]!.comments = [
    {
      id: 1,
      text: '<a href="#" data-vss-mention="version:2.0,user-1">@Alex Doe</a> is it up?',
      createdBy: BLAIR,
      createdDate: new Date(Date.now() - 3 * 3_600_000).toISOString(),
    },
  ];
  await configureMockConnection(page);
  await page.goto(path);
  return store;
}

const saved = (page: Page) =>
  page.getByRole('list', { name: 'Quick replies' }).getByRole('listitem');

test('adds, changes, orders and removes my replies in Settings', async ({ page }) => {
  await open(page, '/settings');
  await expect(saved(page)).toHaveText(
    [/Ready to test/, /I need more details, please\./],
    { timeout: 20_000 },
  );

  await page.getByRole('button', { name: 'Add a quick reply' }).click();
  const box = page.getByLabel('Text', { exact: true });
  await expect(box).toBeFocused();
  const save = page.getByRole('button', { name: 'Save', exact: true });
  await box.fill('ready to  test');
  await expect(page.getByText('You already have this one.')).toBeVisible();
  await expect(save).toBeDisabled();
  await box.fill(LONG);
  await save.click();
  await expect(saved(page)).toHaveCount(3);

  await page.getByRole('button', { name: `Move “${LONG}” up` }).click();
  await expect(saved(page).nth(1)).toContainText(LONG);

  await page.getByRole('button', { name: 'Edit Ready to test' }).click();
  await box.fill('Ready for QA');
  await save.click();
  await expect(saved(page).first()).toContainText('Ready for QA');

  await page.getByRole('button', { name: /^Edit I need more/ }).click();
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(saved(page)).toHaveCount(2);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(saved(page).last()).toContainText('I need more details');

  await page.reload();
  await expect(saved(page)).toHaveText([/Ready for QA/, /Deployed/, /I need more/], {
    timeout: 20_000,
  });
});

test('writes a reply after a name, and goes to Settings and back', async ({ page }) => {
  await open(page, '/my-work?item=101');
  const box = page.getByLabel('Comment on this task');
  await box.click({ timeout: 20_000 });
  await page.getByRole('button', { name: '@Blair Smith' }).click();
  await expect(page.getByRole('button', { name: '@Blair Smith' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Edit quick replies' }).click();
  await expect(page).toHaveURL(/\/settings/);
  const heading = page.getByRole('heading', { name: 'Quick replies' });
  await expect(heading).toBeInViewport();
  await page.goBack();
  await expect(box).toHaveValue('@Blair Smith ', { timeout: 20_000 });

  await box.click();
  await page.getByRole('button', { name: 'Ready to test' }).click();
  await expect(box).toHaveValue('@Blair Smith Ready to test');
  await expect(page.getByRole('group', { name: 'Quick replies' })).toHaveCount(0);
});

test('answers with a quick reply in the Inbox', async ({ page }) => {
  const store = await open(page, '/inbox');
  await page
    .getByRole('button', { name: 'Reply to Blair Smith' })
    .click({ timeout: 20_000 });
  const sheet = page.getByRole('dialog', { name: 'Reply to Blair Smith' });
  await sheet.getByRole('button', { name: 'Ready to test' }).click();
  await expect(sheet.getByRole('textbox')).toHaveValue('@Blair Smith Ready to test');
  await sheet.getByRole('button', { name: 'Send comment' }).click();
  await expect(sheet).toHaveCount(0);
  expect(store[101]!.comments!.at(-1)!.text).toContain('Ready to test');
});

test('saves a comment I sent as a quick reply, without the name', async ({ page }) => {
  const store = await installAdoMocks(page);
  store[101]!.comments = [
    {
      id: 1,
      text: `<a href="#" data-vss-mention="version:2.0,user-2">@Blair Smith</a> ${LONG}`,
      createdBy: ALEX,
      createdDate: '2026-01-05',
    },
  ];
  await configureMockConnection(page);
  await page.goto('/my-work?item=101');
  const menu = page.getByRole('button', { name: 'Edit or delete your comment' });
  await menu.click({ timeout: 20_000 });
  await page.getByRole('menuitem', { name: 'Save as quick reply' }).click();
  await expect(page.getByText('Saved as a quick reply')).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(menu).toBeFocused();
  // Saved already, so it isn't offered again.
  await menu.click();
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Save as quick reply' })).toHaveCount(
    0,
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);

  await page.getByLabel('Comment on this task').click();
  await page.getByRole('button', { name: LONG }).click();
  await expect(page.getByLabel('Comment on this task')).toHaveValue(LONG);
});
