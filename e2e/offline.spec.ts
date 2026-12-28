import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 } });

/** The server can't be reached, though the browser believes it is online. */
async function loseConnection(page: Page) {
  await page.route('**/api/**', (route) => route.abort('internetdisconnected'));
}
async function getConnectionBack(page: Page) {
  await page.unroute('**/api/**');
  // The same signal as the browser gives, instead of waiting for the next check.
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
}

async function keepMyWork(page: Page) {
  await page.goto('/settings');
  const toggle = page.getByRole('switch', { name: 'Keep my work on this device' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
}

const savedCopy = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const request = indexedDB.open('ado-work-companion');
        request.onsuccess = () => {
          const all = request.result.transaction('work').objectStore('work').getAll();
          all.onsuccess = () => {
            request.result.close();
            resolve(JSON.stringify(all.result));
          };
        };
      }),
  );

const task = (page: Page) =>
  page.getByRole('button', { name: /Implement search/ }).first();
/** The sprint map names its tiles for screen readers. */
const tile = (page: Page) =>
  page.getByRole('button', { name: /Implement search|#?101/ }).first();
const offline = (page: Page) => page.getByText(/^Offline\./).first();

test('opens saved work after a restart, and refreshes when the connection is back', async ({
  page,
}) => {
  const store = await installAdoMocks(page);
  await configureMockConnection(page);
  await keepMyWork(page);
  await page.goto('/my-work');
  await expect(task(page)).toBeVisible();
  // A task nobody opened is saved too, with its comments.
  await expect
    .poll(async () => /"detail","[^"]+",101\]/.test(await savedCopy(page)))
    .toBe(true);
  await expect
    .poll(async () => /"comments","[^"]+",102\]/.test(await savedCopy(page)))
    .toBe(true);
  await page.goto('/sprint');
  await expect(tile(page)).toBeVisible();
  await expect
    .poll(async () => (await savedCopy(page)).includes('sprint-items'))
    .toBe(true);

  await loseConnection(page);
  await page.goto('/my-work');
  await expect(task(page)).toBeVisible();
  await expect(offline(page)).toHaveText(/Offline\. Last updated \d/);
  await expect(page.getByText(/Could not load/)).toHaveCount(0);
  await task(page).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('heading', { name: /Implement search/ })).toBeVisible();
  await expect(sheet.getByText(/^Offline\. Last updated/)).toBeVisible();

  await page.goto('/sprint');
  await expect(tile(page)).toBeVisible();

  store[101]!.fields['System.Title'] = 'Implement search again';
  store[101]!.rev += 1;
  await getConnectionBack(page);
  await expect(
    page.getByRole('button', { name: /Implement search again/ }).first(),
  ).toBeVisible();
  await expect(offline(page)).toHaveCount(0);
});

test('keeps nothing unless asked, and offers it once', async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.goto('/my-work');
  await expect(task(page)).toBeVisible();
  await expect(page.getByText(/without a connection\?/)).toHaveCount(0);
  await page.waitForTimeout(1500);
  expect(await savedCopy(page)).toBe('[]');

  await loseConnection(page);
  await page.reload();
  // Not the setup screen, and not "nothing assigned to you" either.
  await expect(page.getByText('Could not load your work')).toBeVisible();
  await expect(page.getByText(/You’re offline\. Connect/).first()).toBeVisible();
  await expect(page).toHaveURL(/\/my-work$/);

  await page.getByRole('button', { name: 'Keep my work' }).click();
  await getConnectionBack(page);
  await expect(task(page)).toBeVisible();
  await expect(page.getByText(/without a connection\?/)).toHaveCount(0);
  await expect.poll(async () => (await savedCopy(page)).includes('my-work')).toBe(true);
});

test('says so when a change needs a connection, and keeps the typed comment', async ({
  page,
}) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.goto('/my-work?item=101');
  const box = page.getByRole('dialog').getByRole('textbox', { name: /comment/i });
  await box.fill('Written on the train');
  await loseConnection(page);
  await page
    .getByRole('button', { name: /^(Send|Comment|Post)/ })
    .last()
    .click();
  await expect(page.getByText(/You’re offline\. Connect/).first()).toBeVisible();
  await expect(box).toHaveValue('Written on the train');
  await getConnectionBack(page);
  await expect(offline(page)).toHaveCount(0);
  await expect(box).toHaveValue('Written on the train');
});

test('deletes the copy when turned off, and on reset', async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  const fill = async () => {
    await keepMyWork(page);
    await page.goto('/my-work');
    await expect.poll(async () => (await savedCopy(page)).includes('my-work')).toBe(true);
    // Never the token, nor the record of the requests.
    expect(await savedCopy(page)).not.toMatch(/authorization|e2e-pat|ado_pat/i);
    await page.goto('/settings');
  };
  await fill();
  await page.getByRole('switch', { name: 'Keep my work on this device' }).click();
  await expect(page.getByText('Offline copy deleted')).toBeVisible();
  expect(await savedCopy(page)).toBe('[]');

  await fill();
  await page.getByRole('button', { name: /^Connection/ }).click();
  await page.getByRole('button', { name: /^Reset/ }).click();
  await expect(page.getByText('Connect so you can work on your tasks')).toBeVisible();
  expect(await savedCopy(page)).toBe('[]');
});

test.describe('installed', () => {
  test.use({ serviceWorkers: 'allow' });

  test('every page opens without a connection, visited before or not', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(
      browserName === 'webkit',
      'WebKit installs no service worker with a test certificate',
    );
    await configureMockConnection(page);
    await page.goto('/help');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await context.setOffline(true);
    // A link to a task: the page opens, and the task says why it isn't there.
    await page.goto('/my-work?item=101');
    await expect(
      page
        .getByRole('dialog')
        .getByText('Could not load this work item', { exact: true }),
    ).toBeVisible();
    for (const [path, title] of [
      ['/sprint', 'Sprint'],
      ['/inbox', 'Inbox'],
      ['/', 'My Work'],
    ] as const) {
      await page.goto(path);
      await expect(
        page.getByRole('heading', { level: 1, name: title }).first(),
      ).toBeAttached();
      await expect(offline(page)).toBeVisible();
    }
    // Between pages, too.
    await page.getByRole('link', { name: 'Sprint' }).last().click();
    await expect(page).toHaveURL(/\/sprint/);
    await expect(offline(page)).toBeVisible();
  });
});
