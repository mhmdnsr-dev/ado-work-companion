import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, locale: 'en-US' });

const back = (page: Page) =>
  page.getByRole('button', { name: 'Back to the previous item' });
const close = (page: Page) => page.getByRole('button', { name: 'Close work item' });
const task = (page: Page) => page.getByRole('dialog', { name: 'Implement search' });
const story = (page: Page) => page.getByRole('dialog', { name: 'Search experience' });
const sibling = (page: Page) => page.getByRole('dialog', { name: 'QA search' });

/** My Work, then a task, its User Story and another of its tasks. */
async function browse(page: Page) {
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.goto('/my-work');
  await page.getByRole('button', { name: /^Open Task 101/ }).click({ timeout: 20_000 });
  await expect(task(page)).toBeVisible();
  await expect(close(page)).toBeVisible();
  await expect(back(page)).toHaveCount(0);

  await task(page)
    .getByRole('button', { name: /^Open User Story: Search experience/ })
    .click();
  await expect(story(page)).toBeVisible();
  await expect(close(page)).toHaveCount(0);
  await story(page)
    .getByRole('region', { name: 'Child items' })
    .getByRole('button', { name: /QA search/ })
    .click();
  await expect(sibling(page)).toBeVisible();
}

test('goes back one item at a time, then closes', async ({ page }) => {
  await browse(page);
  // Reloading forgets nothing.
  await page.reload();
  await back(page).click({ timeout: 20_000 });
  await expect(story(page)).toBeVisible();
  await back(page).click();
  await expect(task(page)).toBeVisible();
  await expect(back(page)).toHaveCount(0);

  // The browser's own buttons agree.
  await page.goForward();
  await expect(story(page)).toBeVisible();
  await expect(back(page)).toBeVisible();
  await page.goBack();
  await expect(task(page)).toBeVisible();

  await close(page).click();
  await expect(page).toHaveURL(/\/my-work$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('closes everything from the menu, and leaves no items to go back to', async ({
  page,
}) => {
  await browse(page);
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Close all items' }).click();
  await expect(page).toHaveURL(/\/my-work$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The next one starts from the beginning.
  await page.getByRole('button', { name: /^Open Task 101/ }).click();
  await expect(close(page)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/my-work$/);
});

test('asks before another item drops unsaved details', async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.goto('/my-work?item=101');
  await task(page)
    .getByRole('button', { name: /^Details/ })
    .click({ timeout: 20_000 });
  await task(page).getByLabel('Title', { exact: true }).fill('Half done');
  const toStory = page.getByRole('button', { name: /^Open User Story/ });
  await toStory.click();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Half done');
  await toStory.click();
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(story(page)).toBeVisible();
  // Nothing is unsaved here, so back doesn't ask.
  await back(page).click();
  await expect(task(page)).toBeVisible();
  // Opened by a link: closing stays in the app.
  await close(page).click();
  await expect(page).toHaveURL(/\/my-work$/);
});

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('a click outside closes everything', async ({ page }) => {
    await browse(page);
    await page.mouse.click(300, 700);
    await expect(page).toHaveURL(/\/my-work$/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
