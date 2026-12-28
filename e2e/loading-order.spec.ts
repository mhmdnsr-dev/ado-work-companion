import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const ANSWER_MS = 150;

/** Every request to Azure DevOps, in the order they start, each answered late. */
async function recordRequests(page: Page) {
  const paths: string[] = [];
  await page.route('**/api/ado/**', async (route) => {
    const url = decodeURIComponent(new URL(route.request().url()).pathname);
    paths.push(url.split('/_apis/')[1] ?? url);
    await new Promise((done) => setTimeout(done, ANSWER_MS));
    await route.fallback();
  });
  return paths;
}

test('the sprint opens without working out my team again', async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  const story = page.getByText('Search experience').first();
  await page.goto('/sprint');
  await expect(story).toBeVisible();

  const paths = await recordRequests(page);
  await page.reload();
  await expect(story).toBeVisible();
  // Which sprint, what is in it, the items: nothing has to come before these.
  const start = paths.indexOf('work/teamsettings/iterations');
  expect(start).toBeGreaterThanOrEqual(0);
  expect(start).toBeLessThan(6);
  expect(paths.slice(0, paths.indexOf('wit/workitems'))).not.toContain('wit/wiql');
});

test('the Inbox mark waits for the screen, and unchanged tasks are not read again', async ({
  page,
}) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  const paths = await recordRequests(page);
  const comments = () => paths.filter((path) => path.endsWith('/comments')).length;
  await page.goto('/my-work');
  await expect(page.getByRole('article', { name: 'Implement search' })).toBeVisible();
  expect(comments()).toBe(0);

  await expect.poll(comments).toBeGreaterThan(0);
  const before = comments();
  await page
    .getByRole('link', { name: /^Inbox/ })
    .first()
    .click();
  await expect(page.getByRole('button', { name: /^Mentions/ })).toBeVisible();
  await page.getByRole('button', { name: 'Refresh' }).first().click();
  await page.waitForTimeout(ANSWER_MS * 5);
  expect(comments()).toBe(before);
});
