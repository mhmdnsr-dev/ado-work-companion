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
  const hero = page.getByRole('region', { name: 'Your sprint' });
  await expect(hero).toBeVisible({ timeout: 20_000 });
  return hero;
}

test('says the work fits, and shows each number once', async ({ page }) => {
  const hero = await open(page, { remaining: 12 });
  await expect(hero.getByRole('heading', { name: 'On track' })).toBeVisible();
  // Today, Thursday, Monday and Tuesday at 8 h; Friday is off.
  await expect(hero).toContainText('20 h to spare before the sprint ends.');
  await expect(hero.getByRole('definition')).toHaveText(['12 h', '32 h']);
  await expect(hero).toContainText('1 item has no remaining hours');
  await expect(page.getByText('day 8 of 14 · ends Dec 22')).toBeVisible();

  const estimate = page.getByRole('region', { name: 'Against the estimate' });
  await expect(estimate.getByRole('definition')).toHaveText(['6 h', '24 h']);
  await expect(estimate).toContainText('about 6 h less than estimated');

  await page.getByRole('button', { name: /^How your time is worked out/ }).click();
  await expect(page.getByText('3 working days × 8 h + 8 h today.')).toBeVisible();
  await expect(page.getByText(/1 day off not counted/)).toBeVisible();

  // Someone else's time isn't known, so they get their work without a verdict.
  await page.getByRole('button', { name: /^Change team and member/ }).click();
  await page.getByRole('checkbox', { name: /^Blair Smith/ }).click();
  await page.getByRole('checkbox', { name: /^Me/ }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(
    page.getByRole('region', { name: 'Sprint for Blair Smith' }),
  ).toBeVisible();
  await expect(hero).toHaveCount(0);
  await expect(page.getByText('your time')).toHaveCount(0);

  await page.getByRole('button', { name: 'Everyone' }).click();
  await expect(page.getByRole('region', { name: 'Team sprint' })).toBeVisible();
  await expect(estimate).toHaveCount(0);
});

test('warns when there is more work than time', async ({ page }) => {
  const hero = await open(page, { remaining: 40 });
  await expect(hero.getByRole('heading', { name: '8 h too much' })).toBeVisible();
});

test('says when the sprint has ended', async ({ page }) => {
  const hero = await open(page, { remaining: 12, today: 26 });
  await expect(hero.getByText('This sprint has ended')).toBeVisible();
  await expect(hero).toContainText('2 items are still open, with 12 h left.');
  await expect(hero).not.toContainText('your time');
  await expect(page.getByText(/· ended Dec\s22 · Team Alpha$/)).toBeVisible();
});
