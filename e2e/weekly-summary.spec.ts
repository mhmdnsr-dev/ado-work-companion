import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
/** A Wednesday. */
const NOW = new Date(2026, 11, 16, 14);
const on = (day: number) => new Date(2026, 11, day, 11).toISOString();

test.use({ viewport: { width: 360, height: 800 } });

/** Task 101: 3 h last week, 2 h on Monday. Bug 102: 1.5 h and closed today. */
async function open(page: Page) {
  await page.clock.setFixedTime(NOW);
  const store = await installAdoMocks(page);
  const task = store[101]!;
  const bug = store[102]!;
  const me = task.fields['System.AssignedTo'];
  const step = (item: typeof task, day: number, extra = {}) => ({
    ...item.fields,
    'System.ChangedBy': me,
    'System.ChangedDate': on(day),
    ...extra,
  });
  task.history = {
    1: step(task, 1),
    2: step(task, 9, { [COMPLETED]: 3 }),
  };
  task.rev = 3;
  Object.assign(task.fields, step(task, 14, { [COMPLETED]: 5 }));
  bug.history = { 1: step(bug, 1) };
  bug.rev = 2;
  Object.assign(
    bug.fields,
    step(bug, 16, { [COMPLETED]: 1.5, 'System.State': 'Closed' }),
  );
  await configureMockConnection(page);
}

async function openWeek(page: Page) {
  await page.goto('/my-work');
  await page
    .getByRole('button', { name: /hours logged today|Hours today/ })
    .click({ timeout: 20_000 });
  await page.getByRole('button', { name: 'My week' }).click();
  return page.getByRole('dialog', { name: 'My week' });
}

test('adds up the week by day and by User Story, as text to send', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test read what was copied');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  const sheet = await openWeek(page);

  const days = sheet.getByRole('list', { name: 'Hours by day' });
  await expect(days.getByText('Monday: 2 hours')).toBeAttached();
  await expect(days.getByText('Tuesday: 0 hours')).toBeAttached();
  await expect(days.getByText('Friday: still to come')).toBeAttached();
  await expect(days.getByRole('listitem')).toHaveCount(5);
  await expect(
    sheet.getByRole('list', { name: 'Hours by User Story' }).getByRole('listitem'),
  ).toContainText([/Search experience.*2 h/, /Authentication.*1.5 h/]);

  const text = sheet.getByLabel('Week text');
  await expect(text).toHaveValue(
    /^Week of Dec 14 \(3\.5 h\)\nMon 2 h, Wed 1\.5 h\n\nFinished\n- #102 Fix login: 1\.5 h\n\nWorked on\n- #101 Implement search: 2 h, 4 h left\n/,
  );

  // Looking at the other week keeps what was typed.
  await text.fill('My own words');
  await sheet.getByRole('button', { name: 'Last week' }).click();
  await expect(text).toHaveValue(/^Week of Dec 7 \(3 h\)\nWed 3 h/);
  await expect(text).not.toHaveValue(/left/);
  await sheet.getByRole('button', { name: 'This week' }).click();
  await expect(text).toHaveValue('My own words');
  await sheet.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(page.getByText('Week copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('My own words');
});

test('starts the week on my own first working day', async ({ page }) => {
  await open(page);
  await page.evaluate(() =>
    localStorage.setItem(
      'ado.workDays',
      JSON.stringify({
        workingDays: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'],
      }),
    ),
  );
  const sheet = await openWeek(page);
  await expect(sheet.getByLabel('Week text')).toHaveValue(/^Week of Dec 13 /);
});

test('says so when the history could not be read, and tries again', async ({ page }) => {
  await open(page);
  let broken = true;
  await page.route('**/workitems/101/revisions**', (route) =>
    broken
      ? route.fulfill({ status: 400, json: { message: 'History is not available.' } })
      : route.fallback(),
  );
  const sheet = await openWeek(page);
  await expect(sheet.getByText('Could not load your week')).toBeVisible();
  broken = false;
  await sheet.getByRole('button', { name: 'Retry' }).click();
  await expect(sheet.getByLabel('Week text')).toHaveValue(/^Week of Dec 14/);
});

test('offers last week when this one is still empty', async ({ page }) => {
  await open(page);
  await page.clock.setFixedTime(new Date(2026, 11, 21, 9));
  const sheet = await openWeek(page);
  await expect(sheet.getByText('Nothing recorded this week')).toBeVisible();
  await sheet.getByRole('button', { name: 'See last week' }).click();
  await expect(sheet.getByLabel('Week text')).toHaveValue(/^Week of Dec 14 \(3\.5 h\)/);
});
