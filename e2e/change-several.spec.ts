import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';
import { ALEX, FUTURE_SPRINT, WIQL_RESULT } from './support/mock-data';

test.use({ viewport: { width: 360, height: 800 } });

const STATE = 'System.State';
const SPRINT = 'System.IterationPath';
const OWNER = 'System.AssignedTo';

/** One in progress (101), three not started (102, 301, 302), and one in another sprint (303). */
async function openMyWork(page: Page) {
  const store = await installAdoMocks(page);
  for (const id of [301, 302, 303]) store[id]!.fields[OWNER] = ALEX;
  store[303]!.fields[STATE] = 'New';
  store[303]!.fields[SPRINT] = FUTURE_SPRINT.path;
  await page.route('**/_apis/wit/wiql**', (route) =>
    route.fulfill({
      json: {
        ...WIQL_RESULT,
        workItems: [101, 102, 301, 302, 303].map((id) => ({ id })),
      },
    }),
  );
  await configureMockConnection(page);
  await page.goto('/my-work');
  await expect(page.getByRole('heading', { name: 'Current tasks' })).toBeVisible({
    timeout: 20_000,
  });
  return store;
}

const bar = (page: Page) => page.getByRole('region', { name: 'Selected items' });
const tick = (page: Page, name: RegExp) => page.getByRole('checkbox', { name });

test('moves several tasks and undoes it in one tap', async ({ page }) => {
  const store = await openMyWork(page);
  await page.getByRole('button', { name: 'Select: Current tasks' }).click();
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
  await expect(bar(page).getByRole('button', { name: 'Move to' })).toBeDisabled();

  await page.getByRole('button', { name: 'Select all: Current tasks' }).click();
  await expect(bar(page)).toContainText('4 selected');
  await tick(page, /^Task 101/).click();
  await tick(page, /^Bug 102/).click();
  await expect(bar(page)).toContainText('2 selected');

  await bar(page).getByRole('button', { name: 'Move to' }).click();
  const sheet = page.getByRole('dialog', { name: 'Move to' });
  await expect(sheet.getByRole('button', { name: 'Removed' })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Closed' }).click();
  // Nothing is saved before the list is confirmed.
  await expect(
    sheet.getByRole('heading', { name: 'Move 2 items to Closed' }),
  ).toBeVisible();
  await expect(sheet.getByRole('listitem')).toHaveCount(2);
  expect(store[301]!.fields[STATE]).toBe('New');
  await sheet.getByRole('button', { name: 'Move 2 items' }).click();

  await expect(page.getByText('2 items moved to Closed')).toBeVisible();
  await expect(bar(page)).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  expect([301, 302, 102].map((id) => store[id]!.fields[STATE])).toEqual([
    'Closed',
    'Closed',
    'New',
  ]);

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('2 items changed back')).toBeVisible();
  expect([301, 302].map((id) => store[id]!.fields[STATE])).toEqual(['New', 'New']);
});

test('keeps what failed selected, with the reason, and tries again', async ({ page }) => {
  const store = await openMyWork(page);
  let refuse = true;
  await page.route(/\/workitems\/302\?/i, (route) =>
    refuse && route.request().method() === 'PATCH'
      ? route.fulfill({ status: 400, json: { message: 'The sprint is locked.' } })
      : route.fallback(),
  );
  await page.getByRole('button', { name: 'Select: Current tasks' }).click();
  await page.getByRole('button', { name: 'Select all: Current tasks' }).click();
  await tick(page, /^Task 101/).click();
  await page.getByRole('button', { name: /^Other sprints/ }).click();
  await tick(page, /^Bug 303/).click();
  await bar(page).getByRole('button', { name: 'Sprint' }).click();
  const sheet = page.getByRole('dialog', { name: 'Change sprint' });
  await sheet.getByRole('option', { name: /Sprint Future/ }).click();
  await expect(
    sheet.getByText('1 item already has this and won’t change.'),
  ).toBeVisible();
  await sheet.getByRole('button', { name: 'Move 3 items' }).click();

  await expect(sheet.getByRole('heading', { name: '1 item not changed' })).toBeVisible();
  await expect(sheet.getByText('The sprint is locked.')).toBeVisible();
  await expect(page.getByText('2 items moved to Sprint Future')).toBeVisible();
  expect(store[301]!.fields[SPRINT]).toBe(FUTURE_SPRINT.path);

  refuse = false;
  await sheet.getByRole('button', { name: 'Try again' }).click();
  await expect(sheet).toBeHidden();
  await expect(bar(page)).toBeHidden();
  expect(store[302]!.fields[SPRINT]).toBe(FUTURE_SPRINT.path);
});

test('assigns search results to someone else', async ({ page }) => {
  const store = await openMyWork(page);
  await page.goto('/search');
  await page.getByRole('button', { name: /^Select: / }).click({ timeout: 20_000 });
  await tick(page, /^Bug 102/).click();
  await bar(page).getByRole('button', { name: 'Assign' }).click();
  const sheet = page.getByRole('dialog', { name: 'Assign to' });
  await sheet.getByRole('option', { name: /Blair Smith/ }).click();
  await sheet.getByRole('button', { name: 'Assign 1 item' }).click();
  await expect(page.getByText('1 item assigned to Blair Smith')).toBeVisible();
  expect(store[102]!.fields[OWNER]).toBe('blair@example.com');

  // Leaving without a change puts the rows and the tab bar back.
  const select = page.getByRole('button', { name: /^Select: / });
  await select.click();
  await bar(page).getByRole('button', { name: 'Stop selecting' }).click();
  await expect(select).toBeFocused();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
});
