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
  const days = page.getByRole('list', { name: 'Your days off' });
  await expect(days).toHaveCount(0);

  const open = page.getByRole('button', { name: 'I’m off on…' });
  await open.click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(open).toBeFocused();
  await open.click();
  await page.getByLabel('First day').fill('2026-12-21');
  await page.getByLabel('Last day, if longer').fill('2026-12-22');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('1 working day × 8 h + 8 h today.')).toBeVisible();
  await expect(page.getByText(/3 days off not counted/)).toBeVisible();

  // It stays, and can go back.
  await expectSum(page, '1 working day × 8 h + 8 h today.');
  await expect(days.getByRole('listitem')).toHaveCount(1);
  const remove = days.getByRole('button', { name: /^Remove: Dec 21/ });
  await remove.click();
  await expect(page.getByText('3 working days × 8 h + 8 h today.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(remove).toBeVisible();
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
  await expect(section.getByText('Days off')).toHaveCount(0);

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
