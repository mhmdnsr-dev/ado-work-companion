import { expect, test } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' });

test.describe('before the scripts arrive', () => {
  test.beforeEach(({ page }) => page.route('**/*.js', (route) => route.abort()));

  test('someone new sees what the app is, or the first step', async ({ page }) => {
    for (const [path, title] of [
      ['/', 'Your Azure DevOps tasks, on your phone'],
      ['/settings', 'Connect so you can work on your tasks'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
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

test('the home page is for search engines and new visitors', async ({
  page,
  request,
}) => {
  await page.goto('/');
  await expect(page).toHaveTitle(
    'ADO Work Companion: your Azure DevOps tasks on your phone',
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index/);
  for (const picture of await page.locator('main picture img').all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect
      .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(560);
  }
  // Daily users never download them.
  expect(await (await request.get('/sw.js')).text()).not.toContain('noprecache/home');
});

test('a mark left from before a reset does not hide the home page', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.dataset.returning = '';
    });
  });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Your Azure DevOps tasks, on your phone' }),
  ).toBeVisible();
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

test('search engines list the public pages and can read that the others are private', async ({
  request,
}) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots.match(/^Disallow: .*$/gm)).toEqual(['Disallow: /api/']);

  const read = async (path: string) => {
    const html = await (await request.get(path)).text();
    return {
      robots: /<meta name="robots" content="([^"]*)"/.exec(html)?.[1],
      canonical: /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1],
    };
  };
  for (const path of ['/', '/help']) {
    const { robots, canonical } = await read(path);
    expect(robots).toBe('index, follow');
    expect(new URL(canonical!).pathname).toBe(path);
  }
  for (const path of [
    '/settings',
    '/my-work',
    '/inbox',
    '/search',
    '/sprint',
    '/queries',
    '/offline',
  ])
    expect(await read(path), path).toEqual({
      robots: 'noindex, nofollow',
      canonical: undefined,
    });
});
