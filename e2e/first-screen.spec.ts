import { expect, test } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' });

test.describe('before the scripts arrive', () => {
  test.beforeEach(({ page }) => page.route('**/*.js', (route) => route.abort()));

  test('someone new sees the first step', async ({ page }) => {
    for (const path of ['/', '/settings']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Connect so you can work on your tasks',
      );
      await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
    }
  });

  test('someone who set up the app sees their page and its tabs', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ado.organization', 'contoso'));
    for (const [path, name] of [
      ['/', 'My Work'],
      ['/settings', 'Settings'],
      ['/sprint', 'Sprint'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
      await expect(
        page.getByRole('navigation', { name: 'Primary' }).getByRole('link'),
      ).toHaveCount(4);
    }
  });
});

test('opens without waiting for the sign-in check', async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route('**/api/config', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/my-work');
  await expect(page.getByRole('article', { name: 'Implement search' })).toBeVisible();
  answer();
  await page.waitForResponse('**/api/config');
  await expect(page.getByRole('article', { name: 'Implement search' })).toBeVisible();
});

test('asks to connect again when the token is gone', async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.route('**/api/config', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: { hasPat: false } })
      : route.continue(),
  );
  await page.goto('/my-work');
  await expect(page).toHaveURL(/\/settings$/);
  await expect(
    page.getByRole('heading', { name: 'Connect so you can work on your tasks' }),
  ).toBeVisible();
  await expect(page.getByText('Implement search')).toHaveCount(0);
  // Opened directly, too.
  await page.goto('/settings');
  await expect(page.getByRole('button', { name: 'Connect', exact: true })).toBeVisible();
});
