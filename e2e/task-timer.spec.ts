import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, locale: 'en-US' });

const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
const START = new Date(2026, 11, 16, 10);
const later = (minutes: number) => new Date(START.getTime() + minutes * 60_000);

async function open(page: Page, path = '/my-work') {
  await page.clock.setFixedTime(START);
  const store = await installAdoMocks(page);
  store[102]!.fields['System.State'] = 'Active';
  await configureMockConnection(page);
  await page.goto(path);
  return store;
}

const startFromMenu = async (page: Page, name = 'Start timer') => {
  await page
    .getByRole('button', { name: 'Actions for Fix login' })
    .click({ timeout: 20_000 });
  await page.getByRole('menuitem', { name }).click();
};
const line = (page: Page) => page.getByRole('list', { name: 'Timers' });
const form = (page: Page) => page.getByRole('form', { name: 'Log time' });

test('times a task from its card, then logs what it filled in', async ({ page }) => {
  const store = await open(page);
  const card = page.getByRole('article', { name: 'Fix login' });
  await startFromMenu(page);
  await expect(page.getByText('Timer started on #102')).toBeVisible();
  await expect(line(page)).toContainText('Fix login');

  // It counts from when it started, also with the app closed.
  await page.clock.setFixedTime(later(47));
  await page.reload();
  await card
    .getByRole('button', { name: 'Stop timer, 47 min' })
    .click({ timeout: 20_000 });
  await expect(form(page).getByText('Timer: 47 min, rounded to 0.75 h')).toBeVisible();
  await expect(form(page).getByLabel('Hours to log')).toHaveValue('0.75');
  const before = Number(store[102]!.fields[COMPLETED] ?? 0);

  await form(page).getByRole('button', { name: 'Log 0.75 hours' }).click();
  await expect(page.getByText(/^Logged 0.75h on #102/)).toBeVisible();
  expect(store[102]!.fields[COMPLETED]).toBe(before + 0.75);
  await expect(line(page)).toHaveCount(0);

  // Undo gives the time back too.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Logged hours removed')).toBeVisible();
  await expect(line(page)).toContainText('47 min');

  // It goes on from there, and the card says so until it's logged.
  await expect(card.getByText('47 min not logged yet')).toBeVisible();
  await startFromMenu(page, 'Continue timer');
  await expect(card.getByRole('button', { name: 'Stop timer, 47 min' })).toBeVisible();
});

test('runs one at a time, and the other keeps its time', async ({ page }) => {
  await open(page, '/my-work?item=101');
  await form(page)
    .getByRole('button', { name: 'Start timer' })
    .click({ timeout: 20_000 });
  await expect(form(page).getByText('Timer running')).toBeVisible();
  await expect(form(page).getByLabel('Hours to log')).toHaveCount(0);

  await page.clock.setFixedTime(later(30));
  await page.goto('/my-work?item=102');
  await form(page)
    .getByRole('button', { name: 'Start timer' })
    .click({ timeout: 20_000 });
  await expect(page.getByText('#101 stopped at 30 min.')).toBeVisible();
  await page.getByRole('button', { name: 'Close work item' }).click();
  await expect(line(page).getByRole('listitem')).toHaveCount(2);

  // A break: continue adds to the 30 minutes.
  await line(page)
    .getByRole('button', { name: /^Log: / })
    .click();
  await form(page).getByRole('button', { name: 'Continue' }).click();
  await page.clock.setFixedTime(later(60));
  await form(page).getByRole('button', { name: 'Stop timer' }).click();
  await expect(form(page).getByText('Timer: 1 h, rounded to 1 h')).toBeVisible();

  await form(page).getByRole('button', { name: 'Discard' }).click();
  await expect(form(page).getByRole('button', { name: 'Start timer' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(form(page).getByText('Timer: 1 h, rounded to 1 h')).toBeVisible();
});

test('does not guess the hours of a forgotten timer', async ({ page }) => {
  await open(page, '/my-work?item=102');
  await form(page)
    .getByRole('button', { name: 'Start timer' })
    .click({ timeout: 20_000 });
  await page.clock.setFixedTime(later(15 * 60 + 20));
  await page.goto('/settings');
  // Stopping from any page leads to the hours.
  await line(page)
    .getByRole('button', { name: /^Stop timer/ })
    .click({ timeout: 20_000 });
  await expect(
    form(page).getByText('The timer ran for 15 h 20 min. Type the hours you worked.'),
  ).toBeVisible({ timeout: 20_000 });
  await expect(form(page).getByLabel('Hours to log')).toHaveValue('');
  await expect(form(page).getByRole('button', { name: 'Log time' })).toBeDisabled();
  await form(page).getByLabel('Hours to log').fill('6');
  await form(page).getByRole('button', { name: 'Log 6 hours' }).click();
  await expect(form(page).getByRole('button', { name: 'Start timer' })).toBeVisible();
});

test('drops a stray tap, stores no task text, and goes with Reset', async ({ page }) => {
  await open(page);
  const card = page.getByRole('article', { name: 'Fix login' });
  await startFromMenu(page);
  await card.getByRole('button', { name: 'Stop timer, 0 min' }).click();
  await expect(page.getByText('It ran for less than a minute.')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await startFromMenu(page);
  const stored = () => page.evaluate(() => localStorage.getItem('ado.timers'));
  expect(await stored()).toContain('102');
  expect(await stored()).not.toContain('Fix login');

  await page.goto('/settings');
  await page.getByRole('button', { name: /^Connection/ }).click({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect.poll(stored).toBeNull();
});
