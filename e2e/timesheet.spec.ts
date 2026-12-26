import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';
const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';

test.describe('today timesheet', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  async function open(page: Page) {
    const store = await installAdoMocks(page);
    await configureMockConnection(page);
    await page.goto('/my-work');
    await page
      .getByRole('button', { name: /^0 of 8 hours logged today/ })
      .click({ timeout: 20_000 });
    const sheet = page.getByRole('dialog', { name: 'Today' });
    await expect(sheet.getByText('Nothing logged yet today.')).toBeVisible();
    return { store, sheet };
  }

  test('logs on several tasks at once, updates the day, and undoes it', async ({
    page,
  }) => {
    const { store, sheet } = await open(page);
    const more = sheet
      .getByRole('group', { name: 'Implement search' })
      .getByRole('button', { name: 'Half an hour more' });
    for (let i = 0; i < 3; i += 1) await more.click();
    await expect(sheet.getByText('4 → 2.5 h left')).toBeVisible();
    await sheet.getByLabel('Hours on Fix login').fill('2');
    await sheet.getByRole('button', { name: 'Log 3.5 hours on 2 tasks' }).click();

    await expect(page.getByText('Logged 3.5h on 2 tasks')).toBeVisible();
    await expect(sheet.getByText('of 8 hours, 4.5 to go')).toBeVisible();
    await expect(
      sheet.getByRole('button', { name: 'Open Fix login, 2 hours today' }),
    ).toBeVisible();
    await expect(sheet.getByLabel('Hours on Fix login')).toHaveValue('');
    expect(store[101]!.fields[COMPLETED]).toBe(1.5);
    expect(store[102]!.fields[REMAINING]).toBe(0);

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('Logged hours removed')).toBeVisible();
    await expect(sheet.getByText('Nothing logged yet today.')).toBeVisible();
    expect(store[101]!.fields[REMAINING]).toBe(4);
    expect(store[102]!.fields[COMPLETED]).toBeUndefined();
  });

  test('keeps only the tasks that failed, ready to retry', async ({ page }) => {
    const { store, sheet } = await open(page);
    let failing = true;
    await page.route(/\/workitems\/102\?/i, (route) =>
      failing && route.request().method() === 'PATCH'
        ? route.fulfill({ status: 400, json: { message: 'Rule: hours are locked.' } })
        : route.fallback(),
    );
    await sheet.getByLabel('Hours on Implement search').fill('1');
    await sheet.getByLabel('Hours on Fix login').fill('0.5');
    await sheet.getByRole('button', { name: 'Log 1.5 hours on 2 tasks' }).click();

    await expect(page.getByText('Logged 1h on 1 task')).toBeVisible();
    await expect(sheet.getByText('Rule: hours are locked.')).toBeVisible();
    await expect(sheet.getByLabel('Hours on Implement search')).toHaveValue('');
    await expect(sheet.getByLabel('Hours on Fix login')).toHaveValue('0.5');
    expect(store[101]!.fields[COMPLETED]).toBe(1);

    failing = false;
    await sheet.getByRole('button', { name: 'Log 0.5 hours on 1 task' }).click();
    await expect(sheet.getByText('of 8 hours, 6.5 to go')).toBeVisible();
    // The first task was not logged twice.
    expect(store[101]!.fields[COMPLETED]).toBe(1);
    expect(store[102]!.fields[COMPLETED]).toBe(0.5);
  });

  test('blocks impossible hours', async ({ page }) => {
    const { sheet } = await open(page);
    await sheet.getByLabel('Hours on Implement search').fill('1');
    await sheet.getByLabel('Hours on Fix login').fill('99');
    await expect(sheet.getByText(/more than 40h/)).toBeVisible();
    await expect(sheet.getByRole('button', { name: /^Log/ })).toBeDisabled();
  });

  test('follows a log made elsewhere, and the target from Settings', async ({ page }) => {
    const { sheet } = await open(page);
    await sheet.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('button', { name: 'Log time', exact: true }).click();
    await page.getByRole('button', { name: 'Log 1 hour' }).click();
    await expect(
      page.getByRole('button', { name: /^1 of 8 hours logged today/ }),
    ).toBeVisible();

    await page.goto('/settings');
    const target = page.getByRole('region', { name: 'Timesheet' });
    await target
      .getByRole('button', { name: 'Half an hour less' })
      .click({ timeout: 20_000 });
    await expect(target.getByText('7.5 h', { exact: true })).toBeVisible();
    await page.goto('/my-work');
    await expect(
      page.getByRole('button', { name: /^1 of 7.5 hours logged today/ }),
    ).toBeVisible({ timeout: 20_000 });
  });
});
