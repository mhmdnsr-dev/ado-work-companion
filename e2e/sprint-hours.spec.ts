import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';
import { ALEX, CURRENT_SPRINT } from './support/mock-data';

const ESTIMATE = 'Microsoft.VSTS.Scheduling.OriginalEstimate';
const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';

test.use({ viewport: { width: 360, height: 800 } });

/** Wednesday the 16th. The sprint ends on Tuesday the 22nd: 5 working days. */
async function open(page: Page, params: { remaining: number; today?: number }) {
  await page.clock.setFixedTime(new Date(2026, 11, params.today ?? 16, 10));
  const store = await installAdoMocks(page);
  Object.assign(store[101]!.fields, {
    [ESTIMATE]: 20,
    [COMPLETED]: 6,
    [REMAINING]: params.remaining,
    'System.ChangedDate': '2026-12-10T10:00:00Z',
  });
  Object.assign(store[102]!.fields, {
    [ESTIMATE]: 4,
    [REMAINING]: undefined,
    'System.ChangedDate': '2026-12-10T10:00:00Z',
  });
  await page.route('**/teamsettings/iterations?**', (route) =>
    route.fulfill({
      json: {
        value: [
          {
            ...CURRENT_SPRINT,
            attributes: {
              startDate: '2026-12-09T00:00:00Z',
              finishDate: '2026-12-22T00:00:00Z',
              timeFrame: 'current',
            },
          },
        ],
      },
    }),
  );
  await page.route('**/capacities?**', (route) =>
    route.fulfill({
      json: {
        teamMembers: [
          {
            teamMember: ALEX,
            daysOff: [{ start: '2026-12-18T00:00:00Z', end: '2026-12-18T00:00:00Z' }],
          },
        ],
      },
    }),
  );
  await configureMockConnection(page);
  await page.goto('/sprint?view=progress');
  const hours = page.getByRole('region', { name: 'Your hours' });
  await expect(hours).toBeVisible({ timeout: 20_000 });
  return hours;
}

test('says the work fits, and shows how the hours relate', async ({ page }) => {
  const hours = await open(page, { remaining: 12 });
  await expect(hours.getByText('On track')).toBeVisible();
  // Today, Thursday, Monday and Tuesday; Friday is off.
  await expect(hours).toContainText('Your remaining work fits, with 20 h to spare.');
  await expect(hours).toContainText('3 working days × 8 h + 8 h today');
  await expect(hours).toContainText('1 day off not counted');
  await expect(hours).toContainText(
    'Completed and remaining add up to 18 h, 6 h less than estimated.',
  );
  await expect(hours).toContainText('1 open item has no remaining hours');
  const bars = hours.getByRole('list', { name: 'Hours compared' }).getByRole('listitem');
  await expect(bars).toHaveText([
    'Estimated24 h',
    'Completed + remaining18 h',
    'Completed + time left38 h',
  ]);

  // A teammate's hours show without a verdict: their time isn't known.
  await page.getByRole('button', { name: /^Change team and member/ }).click();
  await page.locator('#dashboard-member').click();
  await page.getByRole('option', { name: /^Blair Smith/ }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  const theirs = page.getByRole('region', { name: 'Hours', exact: true });
  await expect(theirs).toBeVisible();
  await expect(theirs).not.toContainText('time left');

  await page.getByRole('button', { name: 'Everyone' }).click();
  await expect(page.getByRole('region', { name: 'Team remaining work' })).toBeVisible();
  await expect(theirs).toHaveCount(0);
});

test('warns when there is more work than time', async ({ page }) => {
  const hours = await open(page, { remaining: 40 });
  await expect(hours.getByText('8 h too much')).toBeVisible();
});

test('says when the sprint has ended', async ({ page }) => {
  const hours = await open(page, { remaining: 12, today: 26 });
  await expect(hours.getByText('This sprint has ended')).toBeVisible();
  await expect(hours).toContainText('2 items are still open, with 12 h remaining.');
  await expect(hours).not.toContainText('time left');
});
