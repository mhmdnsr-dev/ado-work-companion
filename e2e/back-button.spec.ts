import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, locale: 'en-US' });

const sheet = (page: Page, name: string | RegExp) => page.getByRole('dialog', { name });

/** From another app, so one step too many shows. */
async function openMyWork(page: Page) {
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.goto('about:blank');
  await page.goto('/my-work');
  await expect(page.getByRole('button', { name: /^Open Task 101/ })).toBeVisible({
    timeout: 20_000,
  });
}

const tab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name });

async function openToday(page: Page) {
  await page
    .getByRole('button', { name: /hours logged today/ })
    .filter({ visible: true })
    .click();
  await expect(sheet(page, 'Today')).toBeVisible();
}

const nothingOpen = async (page: Page) => {
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/my-work$/);
};

for (const name of ['Standup', 'My week']) {
  test(`goes back from ${name} to Today, to My Work, then leaves`, async ({ page }) => {
    await openMyWork(page);
    await openToday(page);
    await sheet(page, 'Today').getByRole('button', { name }).click();
    await expect(sheet(page, name)).toBeVisible();
    await page.goBack();
    await expect(sheet(page, 'Today')).toBeVisible();
    await expect(sheet(page, name)).toHaveCount(0);
    await page.goBack();
    await nothingOpen(page);
    await page.goBack();
    await expect(page).toHaveURL('about:blank');
  });
}

test('closing with the button leaves no extra step', async ({ page }) => {
  await openMyWork(page);
  await openToday(page);
  await sheet(page, 'Today').getByRole('button', { name: 'Close' }).click();
  await nothingOpen(page);
  await openToday(page);
  await page.keyboard.press('Escape');
  await nothingOpen(page);
  await page.goBack();
  await expect(page).toHaveURL('about:blank');
  // Forward doesn't open an empty step.
  await page.goForward();
  await nothingOpen(page);
});

test('asks before typed hours or an edited standup are lost', async ({ page }) => {
  await openMyWork(page);
  await openToday(page);
  const hours = sheet(page, 'Today').getByRole('textbox').first();
  await hours.fill('1.5');
  await sheet(page, 'Today').getByRole('button', { name: 'Standup' }).click();
  const text = page.getByLabel('Standup text');
  await text.fill('My own words');
  await page.goBack();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(text).toHaveValue('My own words');
  // Back on the question means "keep editing".
  await page.goBack();
  await expect(sheet(page, 'Discard your changes?')).toBeVisible();
  // The refused Back has returned to its step: Today, then Standup.
  await page.waitForFunction(() => window.history.state.sheets === 2);
  await page.goBack();
  await expect(sheet(page, 'Discard your changes?')).toHaveCount(0);
  await expect(text).toHaveValue('My own words');
  await page.goBack();
  await page.getByRole('button', { name: 'Discard' }).click();
  // Today is where it was, with the hours still there.
  await expect(hours).toHaveValue('1.5');
  await page.waitForFunction(() => window.history.state.sheets === 1);
  await page.goBack();
  await page.getByRole('button', { name: 'Discard' }).click();
  await nothingOpen(page);
  await page.goBack();
  await expect(page).toHaveURL('about:blank');
});

test('Back adds no steps by itself, which phone browsers would skip', async ({
  page,
}) => {
  await openMyWork(page);
  await openToday(page);
  await sheet(page, 'Today').getByRole('button', { name: 'Standup' }).click();
  const text = page.getByLabel('Standup text');
  await text.fill('My own words');
  await page.evaluate(() => {
    const push = window.history.pushState;
    window.history.pushState = function pushState(...args) {
      document.body.dataset.pushed = 'yes';
      push.apply(this, args);
    };
  });
  const question = sheet(page, 'Discard your changes?');
  for (let round = 0; round < 3; round += 1) {
    await page.goBack();
    await expect(question).toBeVisible();
    await page.goBack();
    await expect(question).toHaveCount(0);
    await expect(text).toHaveValue('My own words');
  }
  await expect(page.locator('body')).not.toHaveAttribute('data-pushed', 'yes');
});

test('an item opened from Today goes back to it', async ({ page }) => {
  await openMyWork(page);
  await openToday(page);
  const today = sheet(page, 'Today');
  await today.getByRole('textbox', { name: /Implement search/ }).fill('1');
  await today.getByRole('button', { name: /^Log / }).click();
  await today.getByRole('button', { name: /^Open Implement search/ }).click();
  await expect(page).toHaveURL(/item=101/);
  await page.getByRole('button', { name: /^State:/ }).click();
  await expect(sheet(page, 'Move to')).toBeVisible();
  await page.goBack();
  await expect(sheet(page, 'Implement search')).toBeVisible();
  await page.getByRole('button', { name: 'Close work item' }).click();
  await expect(sheet(page, 'Today')).toBeVisible();
  await page.goBack();
  await nothingOpen(page);
});

test('edited details ask on Back too', async ({ page }) => {
  await openMyWork(page);
  await page.getByRole('button', { name: /^Open Task 101/ }).click();
  await page.getByRole('button', { name: /^Details/ }).click();
  const title = page.getByLabel('Title', { exact: true });
  await title.fill('Half done');
  // Faster than a person: Back must not already be on its way.
  await page.waitForFunction(() => history.state?.sheets === 1);
  await page.goBack();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(title).toHaveValue('Half done');
  await page.goBack();
  await page.getByRole('button', { name: 'Discard' }).click();
  await nothingOpen(page);
  await page.goBack();
  await expect(page).toHaveURL('about:blank');
});

test('jumping past an edited item leaves no question behind', async ({ page }) => {
  await openMyWork(page);
  await page.getByRole('button', { name: /^Open Task 101/ }).click();
  await page.getByRole('button', { name: /^Details/ }).click();
  await page.getByLabel('Title', { exact: true }).fill('Half done');
  await page.waitForFunction(() => history.state?.sheets === 1);
  await page.evaluate(() => history.go(-2));
  await nothingOpen(page);
  await page.getByRole('button', { name: /^Open Bug 102/ }).click();
  await expect(
    sheet(page, 'Fix login').getByRole('button', { name: /^State:/ }),
  ).toBeVisible();
  await expect(sheet(page, 'Discard your changes?')).toHaveCount(0);
});

test('the create form asks, and a template goes back to its list', async ({ page }) => {
  await openMyWork(page);
  await page
    .getByRole('button', { name: 'New work item' })
    .filter({ visible: true })
    .click();
  await sheet(page, 'New work item').getByLabel('Title').fill('Unsaved idea');
  await page.goBack();
  await page.getByRole('button', { name: 'Discard' }).click();
  await nothingOpen(page);

  await tab(page, 'Sprint').click();
  await page.getByRole('button', { name: 'Add tasks from a template' }).click();
  const templates = sheet(page, 'Task templates');
  await templates.getByRole('button', { name: /new template/i }).click();
  await expect(sheet(page, 'New template')).toBeVisible();
  await page.goBack();
  await expect(templates).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/sprint$/);
});

test('a menu closes first, and a link in a sheet still works', async ({ page }) => {
  await openMyWork(page);
  await page.getByRole('button', { name: /^Open Task 101/ }).click();
  await page.getByRole('button', { name: 'More actions' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(sheet(page, 'Implement search')).toBeVisible();
  await page.goBack();
  await nothingOpen(page);

  await page.getByRole('button', { name: /menu/i }).filter({ visible: true }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await nothingOpen(page);
  await page.goBack();
  await expect(page).toHaveURL('about:blank');
});

test('a tab works while a menu is open', async ({ page }) => {
  await openMyWork(page);
  const more = page.getByRole('button', { name: /^Actions for / }).first();
  await more.click();
  await expect(page.getByRole('menu')).toBeVisible();
  // The menu covers the tabs on the right.
  await tab(page, 'Inbox').click();
  await expect(page).toHaveURL(/\/inbox$/);
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.goBack();
  await nothingOpen(page);
  await page.goBack();
  await expect(page).toHaveURL('about:blank');
});

test('a reload on an open sheet leaves no empty step', async ({ page }) => {
  await openMyWork(page);
  await openToday(page);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Open Task 101/ })).toBeVisible({
    timeout: 20_000,
  });
  await nothingOpen(page);
  await page.goBack();
  await expect(page).toHaveURL('about:blank');
});
