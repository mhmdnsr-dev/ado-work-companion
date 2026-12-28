import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, hasTouch: true });

const crash = (page: Page) =>
  page.getByRole('heading', { name: 'This screen stopped working' });

/** Reading this part of the address fails, until the flag is taken away. */
const breakReading = (page: Page, name: string) =>
  page.addInitScript((broken) => {
    const get = URLSearchParams.prototype.get;
    URLSearchParams.prototype.get = function (key) {
      if (key === broken && !sessionStorage.getItem('repaired'))
        throw new Error('Broken on purpose');
      return get.call(this, key);
    };
  }, name);

const repair = (page: Page) =>
  page.evaluate(() => sessionStorage.setItem('repaired', 'yes'));

test('a crashed screen keeps the navigation, and Reload brings it back', async ({
  page,
}) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  // Only the Sprint screen reads it, so the app around it keeps working.
  await breakReading(page, 'view');
  await page.goto('/sprint');
  await expect(crash(page)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Search' })).toBeVisible();
  await repair(page);
  await page.getByRole('button', { name: 'Reload' }).click();
  await expect(page.getByRole('heading', { name: /In progress/ })).toBeVisible();
  await expect(crash(page)).toHaveCount(0);
});

test('a crash in the navigation shows a way out', async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  // The app bar reads it for the title of an open item.
  await breakReading(page, 'item');
  await page.goto('/my-work?item=101');
  await expect(crash(page)).toBeVisible();
  await repair(page);
  await page.getByRole('link', { name: 'Go to the start page' }).click();
  await expect(page).toHaveURL(/\/my-work$/);
  await expect(page.getByText('Implement search').first()).toBeVisible();
});

test('a crash of the whole app still shows a readable page', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('repaired')) return;
    Object.defineProperty(navigator, 'onLine', {
      get: () => {
        throw new Error('Broken on purpose');
      },
    });
  });
  await page.goto('/help');
  await expect(crash(page)).toBeVisible();
  await expect(page.locator('html')).toHaveClass('dark');
  const background = await page
    .locator('body')
    .evaluate((body) => getComputedStyle(body).backgroundColor);
  expect(background).not.toBe('rgba(0, 0, 0, 0)');
  await repair(page);
  await page.getByRole('button', { name: 'Reload' }).click();
  await expect(page.getByRole('heading', { name: 'Contact' })).toBeVisible();
});
