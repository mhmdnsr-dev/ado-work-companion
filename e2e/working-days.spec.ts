import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';
import { ALEX, CURRENT_SPRINT, TEAM_SETTINGS } from './support/mock-data';

test.use({ viewport: { width: 360, height: 800 }, locale: 'en-US' });

const day = (date: number) => ({
  start: `2026-12-${date}T00:00:00Z`,
  end: `2026-12-${date}T00:00:00Z`,
});

/** Wednesday the 16th. The sprint ends on Tuesday the 22nd, with Friday off for me. */
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 16, 10));
  await installAdoMocks(page);
  const sprint = {
    ...CURRENT_SPRINT,
    attributes: {
      startDate: '2026-12-09T00:00:00Z',
      finishDate: '2026-12-22T00:00:00Z',
      timeFrame: 'current',
    },
  };
  await page.route('**/teamsettings/iterations?**', (route) =>
    route.fulfill({ json: { value: [sprint] } }),
  );
  await page.route('**/capacities?**', (route) =>
    route.fulfill({
      json: { teamMembers: [{ teamMember: ALEX, daysOff: [day(18)] }] },
    }),
  );
  await page.route('**/teamdaysoff?**', (route) =>
    route.fulfill({ json: { daysOff: [day(10)] } }),
  );
  await page.route(/\/_apis\/work\/teamsettings\?/, (route) =>
    route.fulfill({
      json: {
        ...TEAM_SETTINGS,
        workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      },
    }),
  );
  await configureMockConnection(page);
});

async function openSettings(page: Page) {
  await page.goto('/settings');
  const section = page.getByRole('region', { name: 'Timesheet' });
  await expect(
    section.getByText(/^From .+ in Azure DevOps\.$|^Set by you\.$/),
  ).toBeVisible({ timeout: 20_000 });
  return section;
}

/** The sum behind "your time" in Sprint > Progress. */
async function expectSum(page: Page, sum: string) {
  await page.goto('/sprint?view=progress');
  await page
    .getByRole('button', { name: /^How your time is worked out/ })
    .click({ timeout: 20_000 });
  await expect(page.getByText(sum)).toBeVisible();
}

test('takes out the leave I add, and puts it back', async ({ page }) => {
  // From an older version: a past day, and an ADO day off marked as worked.
  await page.addInitScript(() => {
    if (!localStorage.getItem('ado.workDays'))
      localStorage.setItem(
        'ado.workDays',
        JSON.stringify({
          workingDays: null,
          added: [{ start: '2026-12-11', end: '2026-12-11' }],
          worked: ['2026-12-18/2026-12-18'],
        }),
      );
  });
  await expectSum(page, '3 working days × 8 h + 8 h today.');

  // Azure DevOps' own day off, the weekend and the past can't be changed here.
  await page.getByRole('button', { name: /^Days off this sprint/ }).click();
  const days = page.getByRole('group', { name: 'Days off this sprint' });
  await expect(
    days.getByRole('button', { name: 'Friday, December 18, off in Azure DevOps' }),
  ).toBeDisabled();
  for (const name of ['Saturday, December 19', 'Tuesday, December 15'])
    await expect(days.getByRole('button', { name })).toBeDisabled();

  const monday = days.getByRole('button', { name: 'Monday, December 21' });
  await expect(monday).toHaveAttribute('aria-pressed', 'false');
  await monday.click();
  await days.getByRole('button', { name: 'Tuesday, December 22' }).click();
  await expect(page.getByText('1 working day × 8 h + 8 h today.')).toBeVisible();
  await expect(page.getByText(/3 days off not counted/)).toBeVisible();
  await expect(page.getByText('16 h left for you in this sprint')).toBeVisible();

  // It stays, and can go back.
  await expectSum(page, '1 working day × 8 h + 8 h today.');
  await page.getByRole('button', { name: /^Days off this sprint/ }).click();
  await expect(monday).toHaveAttribute('aria-pressed', 'true');
  await monday.click();
  await expect(page.getByText('2 working days × 8 h + 8 h today.')).toBeVisible();
});

test('Settings leads to my days off, whoever the sprint showed last', async ({
  page,
}) => {
  await page.goto('/sprint?view=progress');
  await page.getByRole('button', { name: /^Days off this sprint/ }).waitFor();
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage))
      if (localStorage.getItem(key)!.includes('user-1'))
        localStorage.setItem(
          key,
          localStorage.getItem(key)!.replaceAll('user-1', '__team__'),
        );
  });
  const section = await openSettings(page);
  await section.getByRole('link', { name: 'days off this sprint' }).click();
  const days = page.getByRole('group', { name: 'Days off this sprint' });
  await expect(days).toBeInViewport({ timeout: 20_000 });
  await expect(page).toHaveURL(/\/sprint\?view=progress$/);
});

test('says why there is no calendar after the sprint has ended', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 24, 10));
  await page.goto('/sprint?view=progress&open=days-off');
  await expect(
    page.getByText(/^This sprint was Dec 9 – 22\. You can set your days off here once/),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('group', { name: 'Days off this sprint' })).toHaveCount(0);
});

test('starts from Azure DevOps, and my changes reach the sprint', async ({ page }) => {
  await expectSum(page, '3 working days × 8 h + 8 h today.');

  let section = await openSettings(page);
  await expect(section.getByRole('button', { name: 'Monday' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(section.getByRole('button', { name: 'Saturday' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  await section.getByRole('button', { name: 'Saturday' }).click();
  await expect(section.getByText('Set by you.')).toBeVisible();

  // Thursday, Saturday, Monday and Tuesday. Friday is still off in Azure DevOps.
  await expectSum(page, '4 working days × 8 h + 8 h today.');
  await expect(page.getByText(/Only the working days you set/)).toContainText(
    '1 day off not counted',
  );

  // It can go back.
  section = await openSettings(page);
  await section.getByRole('button', { name: 'Use my team’s days' }).click();
  await expectSum(page, '3 working days × 8 h + 8 h today.');
});

test('keeps one working day, and clears with the other local data', async ({ page }) => {
  const section = await openSettings(page);
  for (const name of ['Monday', 'Tuesday', 'Wednesday', 'Thursday'])
    await section.getByRole('button', { name }).click();
  await expect(section.getByRole('button', { name: 'Friday' })).toBeDisabled();

  await page.getByRole('button', { name: 'Clear local preferences' }).click();
  await expect(section.getByText(/^From .+ in Azure DevOps\.$/)).toBeVisible();
  await expect(section.getByRole('button', { name: 'Monday' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
