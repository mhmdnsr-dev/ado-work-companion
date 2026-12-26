import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';
import { ALEX, CURRENT_SPRINT } from './support/mock-data';

test.use({ viewport: { width: 360, height: 800 } });

const BEFORE = {
  ...CURRENT_SPRINT,
  id: 'sprint-before',
  name: 'Sprint Before',
  attributes: { startDate: '2020-01-01T00:00:00Z', finishDate: '2020-01-14T00:00:00Z' },
};

/** My hours per day in each sprint's Capacity tab. */
async function open(page: Page, hours: { current: number; before: number }) {
  await installAdoMocks(page);
  await page.route('**/teamsettings/iterations?**', (route) =>
    route.fulfill({
      json: {
        value: route.request().url().includes('timeframe=current')
          ? [CURRENT_SPRINT]
          : [BEFORE, CURRENT_SPRINT],
      },
    }),
  );
  await page.route('**/capacities?**', (route) => {
    const current = route.request().url().includes(CURRENT_SPRINT.id);
    const capacityPerDay = current ? hours.current : hours.before;
    return route.fulfill({
      json: { teamMembers: [{ teamMember: ALEX, activities: [{ capacityPerDay }] }] },
    });
  });
  await configureMockConnection(page);
}

const ring = (page: Page, hours: string) =>
  page.getByRole('button', { name: `0 of ${hours} hours logged today` });

test('uses my capacity, from the sprint before when this one is empty', async ({
  page,
}) => {
  await open(page, { current: 0, before: 6.5 });
  await page.goto('/my-work');
  await ring(page, '6.5').click({ timeout: 20_000 });
  const sheet = page.getByRole('dialog', { name: 'Today' });
  await expect(sheet.getByText('of 6.5 hours, 6.5 to go')).toBeVisible();
  await expect(
    sheet.getByText('6.5 hours a day, from your capacity in Sprint Before.'),
  ).toBeVisible();

  await page.goto('/sprint?view=progress');
  await expect(page.getByRole('region', { name: 'Your hours' })).toContainText(
    '6.5 h a day is from your capacity in Sprint Before.',
    { timeout: 20_000 },
  );
});

test('my own number in Settings wins until I give it back', async ({ page }) => {
  await open(page, { current: 7, before: 6.5 });
  await page.goto('/settings');
  const section = page.getByRole('region', { name: 'Timesheet' });
  await expect(section).toContainText(
    '7 hours a day is from your capacity in Sprint Current.',
    { timeout: 20_000 },
  );
  await section.getByRole('button', { name: 'Half an hour less' }).click();
  await expect(section).toContainText('6.5 hours a day is set by you in Settings.');
  await page.goto('/my-work');
  await expect(ring(page, '6.5')).toBeVisible({ timeout: 20_000 });

  await page.goto('/settings');
  await section.getByRole('button', { name: 'Use my sprint capacity' }).click();
  await expect(section).toContainText('7 hours a day is from your capacity');
});
