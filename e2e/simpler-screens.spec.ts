import { expect, test } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
});

test('creates from the tab bar on any screen, and opens the new item there', async ({
  page,
}) => {
  await page.goto('/inbox');
  const tabs = page.getByRole('navigation', { name: 'Primary' });
  await tabs.getByRole('button', { name: 'New work item' }).click({ timeout: 20_000 });
  const form = page.getByRole('dialog', { name: 'New work item' });
  await form.getByLabel('Title').fill('Check the date label');
  await form.getByRole('button', { name: /^Create/ }).click();
  await expect(page).toHaveURL(/\/inbox\?item=9\d\d/);
  await expect(page.getByRole('heading', { name: 'Check the date label' })).toBeVisible();
});

test('opens an item made on Settings in My Work', async ({ page }) => {
  await page.goto('/settings');
  const tabs = page.getByRole('navigation', { name: 'Primary' });
  await tabs.getByRole('button', { name: 'New work item' }).click({ timeout: 20_000 });
  const form = page.getByRole('dialog', { name: 'New work item' });
  await form.getByLabel('Title').fill('Made on Settings');
  await form.getByRole('button', { name: /^Create/ }).click();
  await expect(page).toHaveURL(/\/my-work\?item=9\d\d/);
  await expect(page.getByRole('heading', { name: 'Made on Settings' })).toBeVisible();
});

test('shows the comment choices only while writing', async ({ page }) => {
  await page.goto('/my-work?item=101');
  const box = page.getByLabel('Comment on this task');
  const story = page.getByRole('button', { name: 'User Story', exact: true });
  const quick = page.getByRole('button', { name: 'Ready to test' });
  await expect(box).toBeVisible({ timeout: 20_000 });
  await expect(story).toHaveCount(0);

  await box.tap();
  await expect(story).toBeVisible();
  await page.getByRole('heading', { name: 'Comments', exact: true }).tap();
  await expect(quick).toHaveCount(0);

  // A choice works on the first tap, and keeps the rest open.
  await box.tap();
  await quick.tap();
  await expect(box).toHaveValue('Ready to test');
  await expect(story).toBeVisible();
});

test('logs time from one row, and asks about work left only when needed', async ({
  page,
}) => {
  await page.goto('/my-work?item=101');
  const form = page.getByRole('form', { name: 'Log time' });
  await expect(form.getByRole('button', { name: 'Log 1 hour' })).toBeVisible({
    timeout: 20_000,
  });
  await expect(form.getByLabel(/Hours left after logging/)).toHaveCount(0);
  await form.getByLabel('Hours to log').fill('4');
  await expect(form.getByLabel(/Hours left after logging/)).toBeVisible();
  await form.getByLabel('Hours to log').fill('1');
  await form.getByRole('button', { name: 'Log 1 hour' }).click();
  await expect(page.getByText(/^Logged/)).toBeVisible();
});

test('keeps list, tree and refresh in one menu', async ({ page }) => {
  await page.goto('/search');
  const options = page.getByRole('button', { name: 'List options' });
  await options.click({ timeout: 20_000 });
  await expect(page.getByRole('menuitemradio', { name: 'List' })).toBeChecked();
  await page.getByRole('menuitemradio', { name: 'Tree' }).click();
  await expect(page.getByRole('tree', { name: 'Work items' })).toBeVisible();
  // The menu fades out before it can open again.
  await expect(page.getByRole('menu')).toHaveCount(0);
  await options.click();
  await page.getByRole('menuitem', { name: 'Collapse all' }).click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await options.click();
  await expect(page.getByRole('menuitem', { name: 'Expand all' })).toBeVisible();
});
