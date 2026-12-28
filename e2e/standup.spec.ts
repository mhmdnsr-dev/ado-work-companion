import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';

const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(12, 0, 0, 0);
  return date.toISOString();
};

/** Task 101 got 2.5 hours from me and moved to Active, `days` ago. */
async function open(page: Page, days: number) {
  const store = await installAdoMocks(page);
  const item = store[101]!;
  const me = item.fields['System.AssignedTo'];
  item.rev = 2;
  item.history = {
    1: { ...item.fields, 'System.State': 'New', 'System.ChangedDate': daysAgo(20) },
  };
  Object.assign(item.fields, {
    [COMPLETED]: 2.5,
    'System.ChangedBy': me,
    'System.ChangedDate': daysAgo(days),
  });
  store[102]!.fields['System.Tags'] = 'Blocked';
  await configureMockConnection(page);
  await page.goto('/my-work');
  return store;
}

test('makes the standup from my last day, and copies my edits', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test read what was copied');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, 1);
  await page.getByRole('button', { name: 'Standup' }).click({ timeout: 20_000 });
  const text = page.getByRole('dialog', { name: 'Standup' }).getByLabel('Standup text');
  await expect(text).toHaveValue(
    [
      'Yesterday (2.5 h)',
      '- #101 Implement search: 2.5 h, moved to Active',
      '',
      'Today',
      '- #101 Implement search: 4 h left',
      '',
      'Blocked',
      '- #102 Fix login',
    ].join('\n'),
  );
  await text.fill('My own words');
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(page.getByText('Standup copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('My own words');
});

test('ticks choose what is on today, and keep my edits', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const store = await open(page, 1);
  store[102]!.fields['System.Tags'] = '';
  await page.reload();
  await page.getByRole('button', { name: 'Standup' }).click({ timeout: 20_000 });
  const toggle = page.getByRole('button', { name: /^What’s on today\?/ });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toContainText('1 chosen');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await toggle.click();
  const today = page.getByRole('list', { name: 'Tasks for today' });
  const started = today.getByRole('checkbox', { name: /^Implement search/ });
  const waiting = today.getByRole('checkbox', { name: /^Fix login/ });
  const text = page.getByLabel('Standup text');
  await expect(started).toBeChecked();
  await expect(waiting).not.toBeChecked();

  await text.fill(`Good morning!\n\n${await text.inputValue()}`);
  await waiting.check();
  await expect(toggle).toContainText('2 chosen');
  await started.uncheck();
  await expect(text).toHaveValue(
    /^Good morning![^]*\nToday\n- #102 Fix login.*\n\nBlocked/,
  );
  await waiting.uncheck();
  await expect(text).toHaveValue(/\nToday\n- Nothing started yet\n/);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('opens from the Today sheet and looks past a weekend', async ({ page }) => {
    await open(page, 3);
    await page
      .getByRole('button', { name: /hours logged today/ })
      .click({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Standup' }).click();
    const weekday = new Intl.DateTimeFormat('en', { weekday: 'long' }).format(
      new Date(daysAgo(3)),
    );
    await expect(page.getByLabel('Standup text')).toHaveValue(
      new RegExp(`^${weekday} \\(2\\.5 h\\)`),
    );
    await expect(page.getByRole('dialog', { name: 'Today' })).toHaveCount(0);
  });

  test('says when the history could not be read', async ({ page }) => {
    await open(page, 1);
    await page.route('**/workitems/101/revisions**', (route) =>
      route.fulfill({ status: 400, json: { message: 'History is not available.' } }),
    );
    await page
      .getByRole('button', { name: /hours logged today|Hours today/ })
      .click({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Standup' }).click();
    await expect(page.getByText('Could not load your last day')).toBeVisible();
  });
});
