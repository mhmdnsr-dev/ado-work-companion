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
  // The team's day on the 10th is over.
  const days = section.getByRole('group', { name: 'Days off' });
  await expect(days.getByRole('listitem')).toHaveCount(1);
  await expect(days.getByText('Yours, from Azure DevOps')).toBeVisible();

  await days.getByRole('button', { name: 'I’ll work: Fri, Dec 18' }).click();
  await expect(days.getByText('You work then')).toBeVisible();
  await days.getByRole('button', { name: 'Add days off' }).click();
  await days.getByLabel('First day').fill('2026-12-21');
  await days.getByLabel('Last day, if longer').fill('2026-12-22');
  await days.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(days.getByText('Added by you')).toBeVisible();
  await section.getByRole('button', { name: 'Saturday' }).click();
  await expect(section.getByText('Set by you.')).toBeVisible();

  // Thursday, Friday and Saturday. Monday and Tuesday are off.
  await expectSum(page, '3 working days × 8 h + 8 h today.');
  await expect(page.getByText(/Only the working days you set/)).toContainText(
    '2 days off not counted',
  );

  // All of it can go back.
  section = await openSettings(page);
  await section.getByRole('button', { name: 'Use my team’s days' }).click();
  await section.getByRole('button', { name: /^Remove: Dec 21/ }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await section.getByRole('button', { name: /^Remove: Dec 21/ }).click();
  await expect(section.getByText('Added by you')).toHaveCount(0);
  await expectSum(page, '4 working days × 8 h + 8 h today.');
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
