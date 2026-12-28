import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';

test.use({ viewport: { width: 360, height: 800 } });

async function start(page: Page) {
  const store = await installAdoMocks(page);
  await configureMockConnection(page);
  await page.evaluate(() => localStorage.setItem('ado.keepOffline', 'on'));
  await page.goto('/my-work?item=101');
  await expect(logButton(page)).toBeEnabled();
  // The states to choose from are saved ahead.
  await expect(page.getByRole('button', { name: /^State: Active/ })).toBeVisible();
  await page.waitForTimeout(1500);
  return store[101]!;
}
const logButton = (page: Page) => page.getByRole('button', { name: /^Log \d.* hours?$/ });

async function loseConnection(page: Page) {
  await page.route('**/api/**', (route) => route.abort('internetdisconnected'));
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await expect(page.getByText(/^Offline\./).first()).toBeVisible();
}
async function getConnectionBack(page: Page) {
  await page.unroute('**/api/**');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
}

async function log(page: Page, hours: string) {
  await page.getByRole('textbox', { name: 'Hours to log' }).fill(hours);
  await logButton(page).click();
}
async function moveTo(page: Page, state: string) {
  await page
    .getByRole('button', { name: /^State: / })
    .first()
    .click();
  await page
    .getByRole('dialog', { name: 'Move to' })
    .getByRole('button', { name: state })
    .click();
  // The closing sheet hands the focus back, away from what is typed next.
  await expect(page.getByRole('button', { name: /^State: / }).first()).toBeFocused();
}
const waiting = (page: Page) => page.getByRole('region', { name: 'Waiting to be sent' });

test('sends hours, a state and a comment when the connection is back, even after a restart', async ({
  page,
}) => {
  const item = await start(page);
  const before = Number(item.fields[COMPLETED] ?? 0);
  await loseConnection(page);

  await log(page, '1.5');
  await expect(waiting(page).getByText('Log 1.5 h')).toBeVisible();
  await log(page, '3');
  await moveTo(page, 'Resolved');
  await expect(waiting(page).getByText('Move to Resolved')).toBeVisible();
  await page.getByRole('textbox', { name: /^Comment on/ }).fill('Written on the train');
  await page.getByRole('button', { name: 'Send comment' }).click();
  await expect(waiting(page).getByText('Written on the train')).toBeVisible();

  // Changed my mind about one of them.
  await waiting(page).getByRole('button', { name: 'Cancel: Log 3 h' }).click();
  await expect(waiting(page).getByText('Log 3 h')).toHaveCount(0);

  await page.goto('/my-work');
  await expect(page.getByText('3 changes waiting to be sent')).toBeVisible();
  await expect(
    page.getByText('Waiting to be sent', { exact: true }).first(),
  ).toBeVisible();
  expect(item.fields[COMPLETED] ?? 0).toBe(before);

  await getConnectionBack(page);
  await expect(page.getByText(/changes? (were|was) sent/)).toBeVisible();
  await expect(page.getByText(/waiting to be sent/i)).toHaveCount(0);
  expect(item.fields[COMPLETED]).toBe(before + 1.5);
  expect(item.fields['System.State']).toBe('Resolved');
  expect(item.comments?.filter(({ text }) => text.includes('train'))).toHaveLength(1);
});

test('shows both values when someone changed the state, and lets me choose', async ({
  page,
}) => {
  const item = await start(page);
  await loseConnection(page);
  await moveTo(page, 'Resolved');
  await expect(waiting(page)).toBeVisible();
  item.fields['System.State'] = 'Closed';
  item.rev += 1;
  await page.goto('/my-work');
  await getConnectionBack(page);

  await page.getByRole('button', { name: /^Show 1 change needs your answer/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Needs your answer' });
  await expect(
    sheet.getByText('Someone moved it to Closed. You saw Active and chose Resolved.'),
  ).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Keep Closed' })).toBeVisible();
  expect(item.fields['System.State']).toBe('Closed');
  await sheet.getByRole('button', { name: 'Move to Resolved' }).click();
  await expect.poll(() => item.fields['System.State']).toBe('Resolved');
  await expect(sheet).toHaveCount(0);
});

test('logs hours once when they arrived but the answer got lost', async ({ page }) => {
  const item = await start(page);
  const before = Number(item.fields[COMPLETED] ?? 0);
  let saves = 0;
  await page.route('**/workitems/101**', async (route) => {
    if (route.request().method() !== 'PATCH') return route.fallback();
    saves += 1;
    const operations = route.request().postDataJSON() as { path: string; value: never }[];
    item.history = { ...item.history, [item.rev]: { ...item.fields } };
    for (const { path, value } of operations)
      if (path.startsWith('/fields/')) item.fields[path.slice(8)] = value;
    item.fields['System.ChangedBy'] = item.fields['System.AssignedTo'];
    item.rev += 1;
    return route.abort('connectionreset');
  });
  await log(page, '1');
  await expect(page.getByText('Your change was sent')).toBeVisible();
  expect(saves).toBe(1);
  expect(item.fields[COMPLETED]).toBe(before + 1);
});

test('asks before unsent changes are deleted', async ({ page }) => {
  await start(page);
  await loseConnection(page);
  await log(page, '1');
  await expect(waiting(page)).toBeVisible();
  await page.goto('/settings');
  const toggle = page.getByRole('switch', { name: 'Keep my work on this device' });
  await toggle.click();
  const ask = page.getByRole('dialog', { name: 'Delete what isn’t sent yet?' });
  await ask.getByRole('button', { name: 'Keep' }).click();
  await expect(toggle).toBeChecked();
  await toggle.click();
  await ask.getByRole('button', { name: 'Delete' }).click();
  await expect(toggle).not.toBeChecked();
  await expect(page.getByText(/waiting to be sent/i)).toHaveCount(0);
});

test('notices the connection at once, even while an older check is failing', async ({
  page,
}) => {
  await start(page);
  await loseConnection(page);
  let fail = () => {};
  const asked = new Promise<void>((resolve) => {
    void page.route('**/api/config', async (route) => {
      await new Promise<void>((done) => {
        fail = done;
        resolve();
      });
      await route.abort('internetdisconnected');
    });
  });
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await asked;
  // Back while that question is still open. Its answer is about the past.
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.unroute('**/api/**');
  await page.unroute('**/api/config');
  fail();
  // Without asking again it takes 15 seconds.
  await expect(page.getByText(/^Offline\./)).toHaveCount(0, { timeout: 8_000 });
});
