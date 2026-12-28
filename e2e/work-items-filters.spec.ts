import { expect, test } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.describe('search and filters', () => {
  test.beforeEach(async ({ page }) => {
    await installAdoMocks(page);
    await configureMockConnection(page);
    await page.goto('/search');
    await expect(page.getByRole('list', { name: 'Work items' })).toBeVisible({
      timeout: 20_000,
    });
  });

  test('starts with recent work, then searches everyone as you type', async ({
    page,
  }) => {
    const queries: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/_apis/wit/wiql'))
        queries.push(request.postData() ?? '');
    });
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible({
      timeout: 20_000,
    });
    expect(queries.some((q) => q.includes('@MyRecentActivity'))).toBe(true);

    queries.length = 0;
    await page.getByRole('searchbox').pressSequentially('api test');
    await expect
      .poll(() => queries.find((q) => q.includes("CONTAINS 'test'")))
      .toContain("CONTAINS 'api'");
    // One query for the finished text, not one per letter, and not limited to me.
    expect(queries.filter((q) => q.includes('CONTAINS'))).toHaveLength(1);
    expect(queries[0]).not.toMatch(/@Me|@MyRecentActivity/);
    await expect(
      page.getByRole('heading', { name: /^(Recent activity|Pinned)$/ }),
    ).toHaveCount(0);
  });

  test('an ID finds its item, even one the filters hide', async ({ page }) => {
    await page.getByRole('searchbox').fill('#303');
    const rows = page.getByRole('list', { name: 'Work items' }).getByRole('button');
    await expect(rows).toHaveCount(3);
    await expect(rows.first()).toHaveAccessibleName(/^Open Bug 303: Token refresh/);
  });

  test('applied search and filters show as removable chips', async ({ page }) => {
    const chips = page.getByRole('list', { name: 'Active filters' });
    await expect(chips).toHaveCount(0);

    await page.getByRole('searchbox', { name: 'Search work items' }).fill('search');
    await page.keyboard.press('Enter');
    await expect(page.getByText('2 work items', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Open filters' }).click();
    const sheet = page.getByRole('dialog', { name: 'Filters' });
    await sheet.locator('#work-items-state').click();
    await page.getByRole('option', { name: 'All' }).click();
    await sheet.getByRole('button', { name: 'Show work items' }).click();

    await expect(
      chips.getByRole('button', { name: 'Remove filter: Status: All' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Open filters, 1 active' }),
    ).toBeVisible();

    await chips.getByRole('button', { name: 'Remove filter: Status: All' }).click();
    await expect(page.getByRole('button', { name: 'Open filters' })).toBeVisible();

    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(chips).toHaveCount(0);
  });

  test('filters by me, bugs and this sprint in one tap each', async ({ page }) => {
    const queries: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/_apis/wit/wiql'))
        queries.push((request.postDataJSON() as { query: string }).query);
    });
    const quick = page.getByRole('group', { name: 'Quick filters' });
    const chip = (name: string) => quick.getByRole('button', { name });
    await chip('My items').click();
    await chip('Bugs').click();
    await chip('This sprint').click();
    await expect(
      page.getByRole('button', { name: 'Open filters, 3 active' }),
    ).toBeVisible();
    await expect
      .poll(() => queries.at(-1))
      .toMatch(/WorkItemType\] = 'Bug'.*AssignedTo\] = @Me.*IterationPath\] = '/);
    // A pressed quick filter isn't listed a second time.
    await expect(page.getByRole('list', { name: 'Active filters' })).toHaveCount(0);

    // The filters sheet shows the same choice.
    await page.getByRole('button', { name: 'Open filters, 3 active' }).click();
    const sheet = page.getByRole('dialog', { name: 'Filters' });
    await expect(sheet.getByText('This sprint', { exact: true })).toBeVisible();
    await sheet.getByRole('button', { name: 'Show work items' }).click();

    for (const name of ['My items', 'Bugs', 'This sprint']) {
      await expect(chip(name)).toHaveAttribute('aria-pressed', 'true');
      await chip(name).click();
    }
    await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible();
  });
});
