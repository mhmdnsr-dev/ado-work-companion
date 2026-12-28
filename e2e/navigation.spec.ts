import { expect, test } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.describe('My Work navigation', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test.beforeEach(async ({ page }) => {
    await installAdoMocks(page);
    await configureMockConnection(page);
  });

  test('opens on my work and scopes each tab', async ({ page }) => {
    const queries: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/_apis/wit/wiql'))
        queries.push(request.postData() ?? '');
    });
    const latest = () => queries[queries.length - 1] ?? '';
    const tabs = page.getByRole('navigation', { name: 'Primary' });

    await page.goto('/');
    await expect(page).toHaveURL(/\/my-work$/);
    await expect(tabs.getByRole('link', { name: 'My Work' })).toHaveAttribute(
      'aria-current',
      'page',
      { timeout: 20_000 },
    );
    // My Work also asks for today's hours, in either order.
    await expect
      .poll(() => queries.some((query) => query.includes('[System.AssignedTo] = @Me')))
      .toBe(true);

    await tabs.getByRole('link', { name: 'Inbox' }).click();
    await expect(page.getByRole('button', { name: 'Mentions' })).toBeVisible();
    await expect
      .poll(() => queries.some((query) => query.includes('@RecentMentions')))
      .toBe(true);
    await page.getByRole('button', { name: 'Following' }).click();
    await expect.poll(latest).toContain('@Follows');

    await tabs.getByRole('link', { name: 'Search' }).click();
    await expect(page.getByRole('searchbox')).toBeVisible();
    await expect.poll(latest).toContain('@MyRecentActivity');
  });

  test('saved search filters never narrow My Work', async ({ page }) => {
    await page.goto('/search');
    await page.getByRole('button', { name: 'Open filters' }).click({ timeout: 20_000 });
    const sheet = page.getByRole('dialog', { name: 'Filters' });
    await sheet.locator('#work-items-state').click();
    await page.getByRole('option', { name: 'Done / closed' }).click();
    await sheet.getByRole('button', { name: 'Save filters' }).click();
    await expect(page.getByText('Filters saved for this project')).toBeVisible();

    const wiql = page.waitForRequest((request) =>
      Boolean(request.postData()?.includes('[System.AssignedTo] = @Me')),
    );
    await page.goto('/my-work');
    expect((await wiql).postData()).toContain("[System.State] <> 'Closed'");
  });

  test('old links still open the same item', async ({ page }) => {
    await page.goto('/work-items?item=101');
    await expect(page).toHaveURL(/\/search\?item=101$/);
    await expect(page.getByRole('dialog', { name: 'Implement search' })).toBeVisible({
      timeout: 20_000,
    });
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/sprint$/);
  });

  test('every screen fits a 360px phone', async ({ page }) => {
    for (const path of [
      '/my-work',
      '/inbox',
      '/search',
      '/sprint',
      '/queries',
      '/settings',
      '/help',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({
        timeout: 20_000,
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
});
