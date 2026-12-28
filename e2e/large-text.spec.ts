import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });

const LONG_TITLE =
  'Q4-CORE-WT1-T3253-004 Add Sponsored Flights to the results page for travellers';

async function enlargeText(page: Page) {
  await page.addInitScript(() => {
    const enlarge = () =>
      document.documentElement?.style.setProperty('font-size', '200%', 'important');
    enlarge();
    document.addEventListener('DOMContentLoaded', enlarge);
  });
}

/** Text and buttons that reach past the screen, where nobody can get to them. */
const cutOff = (page: Page) =>
  page.evaluate(() => {
    const top = [...document.querySelectorAll('[role=dialog]')].at(-1) ?? document.body;
    return [...top.querySelectorAll('*')]
      .filter((element) => {
        const { left, right, width } = element.getBoundingClientRect();
        // Hidden on purpose: for screen readers, and the trap for spam.
        if (width < 2 || right < 0 || element.closest('.sr-only')) return false;
        // A row made to be scrolled sideways.
        if (element.closest('.overflow-x-auto')) return false;
        if (!element.checkVisibility({ visibilityProperty: true })) return false;
        const tight =
          element.matches('button') && element.scrollWidth > element.clientWidth + 2;
        const said = element.matches('button, a, input, h1, h2, h3, p, dt, dd, label');
        return tight || (said && (right > innerWidth + 1 || left < -1));
      })
      .map((element) => `${element.tagName} ${element.textContent?.slice(0, 40)}`);
  });

async function expectToFit(page: Page, name: string) {
  await expect.poll(() => cutOff(page), name).toEqual([]);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width, name).toBe(360);
}

test('public pages fit with text at 200%', async ({ page }) => {
  await enlargeText(page);
  for (const path of [
    '/',
    '/help',
    '/settings',
    '/help/azure-devops-token',
    '/help/log-hours-azure-devops',
    '/help/azure-devops-on-phone',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await expectToFit(page, path);
  }
});

test('the app fits with text at 200%', async ({ page }) => {
  const store = await installAdoMocks(page);
  store[101]!.fields['System.Title'] = LONG_TITLE;
  await configureMockConnection(page);
  await enlargeText(page);
  const title = page.getByText(LONG_TITLE).first();
  for (const [path, ready] of [
    ['/my-work', title],
    ['/inbox', title],
    ['/search', title],
    ['/sprint', page.getByRole('heading', { name: /In progress/ })],
    ['/sprint?view=progress', page.getByText('Against the estimate')],
    ['/queries', page.getByText('My Queries')],
    ['/settings', page.getByRole('heading', { name: 'Working days' })],
    ['/my-work?item=101', page.getByRole('dialog').getByText(LONG_TITLE).first()],
  ] as const) {
    await page.goto(path);
    await expect(ready).toBeVisible();
    await expectToFit(page, path);
  }
  await page.goto('/search');
  await page.getByRole('button', { name: 'Open filters' }).click();
  await expect(page.getByRole('button', { name: 'Save filters' })).toBeVisible();
  await expectToFit(page, 'filters');
});
