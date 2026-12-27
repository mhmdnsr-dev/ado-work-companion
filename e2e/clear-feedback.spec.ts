import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 }, locale: 'en-US' });

const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';
const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
const ESTIMATE = 'Microsoft.VSTS.Scheduling.OriginalEstimate';

async function openTask(page: Page, fields: Record<string, unknown>) {
  const store = await installAdoMocks(page);
  Object.assign(store[101]!.fields, fields);
  await configureMockConnection(page);
  await page.goto('/my-work?item=101');
  const form = page.getByRole('form', { name: 'Log time' });
  await expect(form).toBeVisible({ timeout: 20_000 });
  return { store, form };
}

/** Holds matching requests that change something until the returned call. */
async function hold(page: Page, url: string) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(url, async (route) => {
    if (route.request().method() !== 'GET') await released;
    await route.fallback();
  });
  return release;
}

test('says so before and after logging on a task with no hours left', async ({
  page,
}) => {
  const { store, form } = await openTask(page, {
    [REMAINING]: 0,
    [COMPLETED]: 2,
    [ESTIMATE]: 2,
  });
  await expect(form.getByText('No hours left on this task')).toBeVisible();
  await expect(form.getByText(/It makes 3 h of the 2 h estimated/)).toBeVisible();
  await form.getByRole('button', { name: 'Log 1 hour' }).click();
  await expect(page.getByText('Logged 1h on #101 · 1h over')).toBeVisible();
  expect(store[101]!.fields[COMPLETED]).toBe(3);
});

test('knows that closing a task empties its hours', async ({ page }) => {
  const { store, form } = await openTask(page, {
    'System.State': 'Closed',
    [REMAINING]: undefined,
    [COMPLETED]: 4,
    [ESTIMATE]: 4,
  });
  await expect(form.getByText('This task is Closed')).toBeVisible();
  await expect(form.getByLabel(/Hours left after logging/)).toHaveCount(0);
  await form.getByRole('button', { name: 'Log 1 hour' }).click();
  await expect(page.getByText('Logged 1h on #101 · 1h over')).toBeVisible();
  expect(store[101]!.fields[COMPLETED]).toBe(5);
  // Azure DevOps keeps it empty, so nothing is written there.
  expect(store[101]!.fields[REMAINING]).toBeUndefined();

  // Opened again: none left, not "No estimate".
  store[101]!.fields['System.State'] = 'Active';
  await page.reload();
  await expect(page.getByText('0 h left of 4')).toBeVisible();
  await expect(form.getByText('No hours left on this task')).toBeVisible();
});

test('says nothing on a task nobody estimated, and how to log more than 8', async ({
  page,
}) => {
  const { form } = await openTask(page, { [REMAINING]: undefined });
  await expect(form.getByRole('button', { name: 'Log 1 hour' })).toBeVisible();
  await expect(form.getByRole('status')).toHaveCount(0);
  await form.getByLabel('Choose hours').fill('8');
  await expect(form.getByText('More than 8 hours? Type them in the box.')).toBeVisible();
  await form.getByLabel('Hours to log').fill('9.5');
  await expect(form.getByRole('button', { name: 'Log 9.5 hours' })).toBeEnabled();
});

test('shows that following is being saved, on the button and from a menu', async ({
  page,
}) => {
  await openTask(page, {});
  let release = await hold(page, '**/_apis/notification/subscriptions**');
  const button = page.getByRole('button', { name: 'Follow', exact: true });
  await button.click();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await expect(button.locator('.animate-spin')).toBeVisible();
  release();
  await expect(page.getByRole('button', { name: 'Following' })).toBeEnabled();

  await page.goto('/my-work');
  release = await hold(page, '**/_apis/notification/subscriptions**');
  await page.getByRole('button', { name: 'Actions for Fix login' }).click();
  await page.getByRole('menuitem', { name: 'Follow' }).click();
  await expect(page.getByText('Following #102…')).toBeVisible();
  release();
  await expect(page.getByText('Following #102', { exact: true })).toBeVisible();
  await expect(page.getByText('Following #102…')).toHaveCount(0);
});

test('shows that an undo is being saved, and how it ended', async ({ page }) => {
  const { form } = await openTask(page, { [REMAINING]: 4 });
  await form.getByRole('button', { name: 'Log 1 hour' }).click();
  await expect(page.getByText('Logged 1h on #101 · 3h remaining')).toBeVisible();
  const release = await hold(page, '**/_apis/wit/workitems/101**');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Undoing…')).toBeVisible();
  release();
  await expect(page.getByText('Logged hours removed')).toBeVisible();
  await expect(page.getByText('Undoing…')).toHaveCount(0);
});
