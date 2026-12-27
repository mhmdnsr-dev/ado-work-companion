import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, locale: 'en-US' });

const PATHS = {
  'My Work': '/my-work',
  Inbox: '/inbox',
  Search: '/search',
  Sprint: '/sprint',
};
type Tab = keyof typeof PATHS;

const at = (page: Page, path: string) =>
  expect.poll(() => new URL(page.url()).pathname, { timeout: 10_000 }).toBe(path);

async function tap(page: Page, name: Tab) {
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name })
    .click({ timeout: 20_000 });
  await at(page, PATHS[name]);
  await expect(page.locator('.app-bar-title')).toHaveText(name);
}

async function openFromMenu(page: Page, name: string, path: string) {
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('dialog').getByRole('link', { name }).click();
  await at(page, path);
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

async function start(page: Page, path: string) {
  await installAdoMocks(page);
  await configureMockConnection(page);
  // Another app: getting here means ours was left.
  await page.goto('about:blank');
  await page.goto(path);
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible({
    timeout: 20_000,
  });
}

async function leaves(page: Page) {
  await page.goBack();
  await expect(page).toHaveURL('about:blank');
}

test('any tab goes back to My Work, and My Work leaves the app', async ({ page }) => {
  await start(page, '/');
  await at(page, '/my-work');
  await tap(page, 'Inbox');
  await tap(page, 'Search');
  await tap(page, 'Sprint');
  await page.goBack();
  await at(page, '/my-work');
  await expect(page.locator('.app-bar-title')).toHaveText('My Work');
  await leaves(page);
});

test('tapping My Work leaves the app next, however many tabs came before', async ({
  page,
}) => {
  await start(page, '/my-work');
  for (const name of ['Inbox', 'My Work', 'Sprint', 'Search', 'My Work'] as const)
    await tap(page, name);
  // Tapping it again adds nothing.
  await tap(page, 'My Work');
  await leaves(page);
});

test('a page from the menu goes back to where it was opened', async ({ page }) => {
  await start(page, '/my-work');
  await tap(page, 'Sprint');
  await openFromMenu(page, 'Settings', '/settings');
  await page.goBack();
  await at(page, '/sprint');
  await openFromMenu(page, 'Queries', '/queries');
  await openFromMenu(page, 'Settings', '/settings');
  // A tab clears them all.
  await tap(page, 'Inbox');
  await page.goBack();
  await at(page, '/my-work');
  await leaves(page);
});

test('Home on the Help page goes back to My Work', async ({ page }) => {
  await start(page, '/my-work');
  await tap(page, 'Search');
  await openFromMenu(page, 'Help & About', '/help');
  await page.getByRole('link', { name: 'Home' }).click();
  await at(page, '/my-work');
  await expect(page.locator('.app-bar-title')).toHaveText('My Work');
  await leaves(page);
});

test('an item on another tab closes first, also after a reload', async ({ page }) => {
  await start(page, '/my-work');
  await tap(page, 'Search');
  await page
    .getByRole('button', { name: /Implement search/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/search\?item=101/);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Close work item' })).toBeVisible({
    timeout: 20_000,
  });
  await page.goBack();
  await expect(page).toHaveURL(/\/search$/);
  await tap(page, 'Inbox');
  await page.goBack();
  await at(page, '/my-work');
  await leaves(page);
});

test('an item made on Settings opens over My Work', async ({ page }) => {
  await start(page, '/my-work');
  await openFromMenu(page, 'Settings', '/settings');
  await page
    .getByRole('button', { name: 'New work item' })
    .filter({ visible: true })
    .click();
  const form = page.getByRole('dialog', { name: 'New work item' });
  await form.getByLabel('Title').fill('Made on Settings');
  await form.getByRole('button', { name: /^Create/ }).click();
  await expect(page).toHaveURL(/\/my-work\?item=9\d\d/);
  await expect(page.getByRole('dialog', { name: 'Made on Settings' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/my-work$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await leaves(page);
});

test('starting on another tab still works', async ({ page }) => {
  await start(page, '/inbox');
  await tap(page, 'Sprint');
  await tap(page, 'My Work');
  await tap(page, 'Search');
  await page.goBack();
  await at(page, '/my-work');
  await leaves(page);
});

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('every page is a step, like on a website', async ({ page }) => {
    await installAdoMocks(page);
    await configureMockConnection(page);
    await page.goto('/my-work');
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const name of ['Inbox', 'Sprint'] as const) {
      await nav.getByRole('link', { name }).click();
      await at(page, PATHS[name]);
    }
    await page.goBack();
    await at(page, '/inbox');
    await page.goBack();
    await at(page, '/my-work');
  });
});
