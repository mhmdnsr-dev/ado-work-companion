import { expect, test } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const OTHER_SPRINT = {
  id: 'sprint-other',
  name: 'Sprint Other',
  path: 'Mock Project\\Sprint Other',
  attributes: { startDate: '2026-10-01T00:00:00Z', finishDate: '2026-11-11T00:00:00Z' },
};

test.describe('sprint defaults and layout', () => {
  test.beforeEach(async ({ page }) => {
    await installAdoMocks(page);
  });

  test('selects the first team and current member without extra cards', async ({
    page,
  }) => {
    await configureMockConnection(page);
    await page.goto('/sprint');

    const scope = page.getByRole('button', {
      name: 'Change team and member. Now Team Alpha, Me (Alex Doe)',
    });
    await expect(scope).toBeVisible({ timeout: 20_000 });
    await scope.click();
    const sheet = page.getByRole('dialog', { name: 'Sprint scope' });
    await expect(sheet.locator('#dashboard-team')).toContainText('Team Alpha');
    await expect(sheet.locator('#dashboard-member')).toContainText('Me (Alex Doe)');
    await sheet.getByRole('button', { name: 'Done' }).click();

    await expect(page.getByText('Quick Actions', { exact: true })).toHaveCount(0);
    await expect(page.getByText(/api version/i)).toHaveCount(0);
    await expect(page.getByText(/personal access token/i)).toHaveCount(0);
  });

  test('opens the team whose sprint has your work, until you choose another', async ({
    page,
  }) => {
    await page.route(/Team%20Alpha\/_apis\/work\/teamsettings\/iterations\?/, (route) =>
      route.fulfill({ json: { count: 1, value: [OTHER_SPRINT] } }),
    );
    await configureMockConnection(page);
    // Older versions saved the first team in the list as if it was chosen.
    await page.evaluate(
      (value) => localStorage.setItem('ado.dashboardTeam', value),
      JSON.stringify({
        organization: 'contoso',
        project: 'Mock Project',
        team: 'Team Alpha',
      }),
    );
    await page.goto('/sprint');
    await expect(page.getByRole('button', { name: /Now Team Beta, Me/ })).toBeVisible({
      timeout: 20_000,
    });

    await page.getByRole('button', { name: /^Change team and member/ }).click();
    await page.locator('#dashboard-team').click();
    await page.getByRole('option', { name: /^Team Alpha/ }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await page.reload();
    await expect(page.getByRole('button', { name: /Now Team Alpha/ })).toBeVisible({
      timeout: 20_000,
    });
  });

  test('picks a team with the keyboard, and names each field', async ({ page }) => {
    await configureMockConnection(page);
    await page.goto('/sprint');
    await page
      .getByRole('button', { name: /^Change team and member/ })
      .click({ timeout: 20_000 });
    const team = page.getByRole('combobox', { name: 'Team: Team Alpha' });
    await team.focus();
    await page.keyboard.press('Enter');

    const search = page.getByRole('combobox', { name: 'Search: Team' });
    await expect(search).toBeFocused();
    await expect(page.getByRole('option', { name: /^Team Alpha/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await search.fill('nothing like this');
    await expect(page.getByRole('status').getByText('No matches')).toBeVisible();
    await search.fill('team');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('combobox', { name: 'Team: Team Beta' })).toBeFocused();
  });

  test('leads with your sprint numbers and opens your work for quick updates', async ({
    page,
  }) => {
    await configureMockConnection(page);
    await page.goto('/sprint?view=progress');

    const summary = page.getByRole('region', { name: 'Your remaining work' });
    await expect(summary).toBeVisible({ timeout: 20_000 });
    // Alex owns Implement search (4h) and Fix login (2h) in the sprint.
    await expect(summary).toContainText('6h');
    await expect(summary).toContainText('Open2');
    await expect(page.getByRole('meter', { name: 'Sprint time elapsed' })).toBeVisible();

    const open = page.getByRole('region', { name: /Your open work/ });
    await expect(open.getByRole('listitem').getByRole('button')).toHaveCount(2);
    // In-progress work comes first.
    await expect(
      open.getByRole('listitem').getByRole('button').first(),
    ).toHaveAccessibleName(/^Open Task 101: Implement search/);

    await expect(
      page.getByRole('img', { name: 'Not started 1, In progress 1' }),
    ).toBeVisible();

    // The burndown keeps every value reachable without hovering.
    await page.getByText('Show data', { exact: true }).click();
    await expect(
      page.getByRole('table', { name: 'Remaining and ideal work per day' }),
    ).toBeVisible();

    await open.getByRole('listitem').getByRole('button').first().click();
    await expect(page).toHaveURL(/item=101/);
    await expect(page.getByRole('form', { name: 'Log time' })).toBeVisible();
  });

  test('draws the team burndown itself without Analytics access or a picture', async ({
    page,
  }) => {
    await page.route('**/api/analytics/**', (route) =>
      route.fulfill({ status: 403, json: { message: 'Analytics scope missing' } }),
    );
    await page.route('**/chartimages/burndown**', (route) =>
      route.fulfill({ status: 404, json: { message: 'Not found' } }),
    );
    await configureMockConnection(page);
    await page.goto('/sprint?view=progress');
    await page
      .getByRole('button', { name: /^Change team and member/ })
      .click({ timeout: 20_000 });
    await page.locator('#dashboard-member').click();
    await page.getByRole('option', { name: /^Everyone Sprint summary/ }).click();
    await page.getByRole('button', { name: 'Done' }).click();

    const burndown = page.getByRole('region', { name: 'Burndown' });
    await expect(burndown.getByText(/Estimated from the sprint’s current/)).toBeVisible();
    await burndown.getByText('Show data', { exact: true }).click();
    await expect(burndown.getByRole('table')).toBeVisible();
  });

  test('settings selects the first project when none is saved', async ({ page }) => {
    await configureMockConnection(page, { project: '' });
    await page.goto('/settings');

    await expect(page.locator('#project-combobox')).toContainText('Alpha Project', {
      timeout: 20_000,
    });
    await page.locator('#project-combobox').click();
    await expect(page.getByRole('option', { name: 'Alpha Project' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('option', { name: 'Beta Project' })).toBeVisible();
  });
});

for (const width of [320, 390, 430]) {
  test.describe(`mobile toasts at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test('stays between the sticky header and the bottom navigation', async ({
      page,
    }) => {
      await installAdoMocks(page);
      await configureMockConnection(page);
      await page.goto('/search');

      await page.getByRole('button', { name: 'Open filters' }).click();
      await page.getByRole('button', { name: 'Save filters' }).click();
      await expect(
        page.getByText('Filters saved for this project', { exact: true }),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Show work items' }).click();

      // Let the enter animation settle before measuring the toast.
      await page.waitForTimeout(700);

      const header = page.locator('header').filter({ hasText: 'Search' }).first();
      const nav = page.getByRole('navigation', { name: 'Primary' });
      const toast = page.locator('[data-sonner-toast]').first();

      const [headerBox, navBox, toastBox] = await Promise.all([
        header.boundingBox(),
        nav.boundingBox(),
        toast.boundingBox(),
      ]);
      expect(headerBox).not.toBeNull();
      expect(navBox).not.toBeNull();
      expect(toastBox).not.toBeNull();

      expect(headerBox!.y).toBeLessThanOrEqual(1);
      expect(toastBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1);
      expect(toastBox!.y + toastBox!.height).toBeLessThanOrEqual(navBox!.y + 1);
      expect(toastBox!.y).toBeLessThan(844 / 2);

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasHorizontalOverflow).toBe(false);
    });
  });
}
