import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

/**
 * How many requests to Azure DevOps each screen and action may make. When this
 * fails, look at the list it prints before raising a number: a change should
 * reload only what it can affect (`features/work-items/item-changes.ts`).
 */
test.use({ viewport: { width: 360, height: 800 } });

const API = '**/api/{ado,analytics}/**';

/**
 * What is asked while doing something, until it stays quiet. With `message`,
 * nothing but the save is answered before that text shows: a person shouldn't
 * wait for lists to reload to know that it's saved.
 */
async function requests(page: Page, act: () => Promise<unknown>, message?: RegExp) {
  const asked: string[] = [];
  let open = 0;
  let last = Date.now();
  let release = () => {};
  const shown = new Promise<void>((resolve) => (release = resolve));
  if (!message) release();
  await page.route(API, async (route) => {
    const request = route.request();
    const path = decodeURIComponent(new URL(request.url()).pathname).split('/_apis/')[1];
    asked.push(`${request.method()} ${path ?? request.url()}`);
    open += 1;
    if (request.method() === 'GET' || path === 'wit/wiql') await shown;
    await route.fallback();
    open -= 1;
    last = Date.now();
  });
  await act();
  if (message) await expect(page.getByText(message).first()).toBeVisible();
  release();
  last = Date.now();
  await expect
    .poll(() => open === 0 && Date.now() - last > 600, { intervals: [100] })
    .toBe(true);
  await page.unroute(API);
  return asked;
}

function expectAtMost(limit: number, asked: string[]) {
  expect(asked.length, asked.join('\n')).toBeLessThanOrEqual(limit);
}

/** With "Keep my work on this device" on, which asks for the most. */
async function open(page: Page, path: string, ready: string) {
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.evaluate(() => localStorage.setItem('ado.keepOffline', 'on'));
  await requests(page, async () => {
    await page.goto(path);
    await expect(page.getByText(ready).first()).toBeVisible({ timeout: 20_000 });
    // The Inbox count waits until the screen has settled.
    await page.waitForTimeout(1000);
  });
}

for (const { path, ready, first, again } of [
  { path: '/my-work', ready: 'Fix login', first: 20, again: 4 },
  { path: '/my-work?item=101', ready: 'Comments', first: 27, again: 4 },
  { path: '/inbox', ready: 'Fix login', first: 8, again: 0 },
  { path: '/search', ready: 'Fix login', first: 10, again: 0 },
  { path: '/sprint', ready: 'Search experience', first: 18, again: 2 },
  { path: '/sprint?view=progress', ready: 'Burndown', first: 25, again: 4 },
])
  test(`${path} opens and catches up with few requests`, async ({ page }) => {
    await installAdoMocks(page);
    await configureMockConnection(page);
    const opening = await requests(page, async () => {
      await page.goto(path);
      await expect(page.getByText(ready).first()).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(1000);
    });
    expect(opening.length).toBeGreaterThan(5);
    expectAtMost(first, opening);

    // Back in the app after a minute.
    const returning = await requests(page, () =>
      page.evaluate(() => {
        const now = Date.now.bind(Date);
        Date.now = () => now() + 60_000;
        document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
      }),
    );
    expectAtMost(again, returning);
    // It still catches up with what others did.
    if (again > 0) expect(returning.length).toBeGreaterThan(0);
  });

const moveTo = (page: Page, state: string) =>
  page
    .getByRole('dialog', { name: 'Move to' })
    .getByRole('button', { name: state, exact: true })
    .click();

test('My Work: hours, undo and a state', async ({ page }) => {
  await open(page, '/my-work', 'Fix login');
  const choose = async (action: string) => {
    await page.getByRole('button', { name: 'Actions for Fix login' }).click();
    await page.getByRole('menuitem', { name: action }).click();
  };
  await choose('Log time');
  const log = page.getByRole('button', { name: 'Log 1 hour' });
  expectAtMost(4, await requests(page, () => log.click(), /Logged 1h on #102/));
  const undo = page.getByRole('button', { name: 'Undo' });
  expectAtMost(4, await requests(page, () => undo.click(), /Logged hours removed/));
  await choose('Move to');
  expectAtMost(3, await requests(page, () => moveTo(page, 'Active'), /#102 moved to/));
  // From the answer, before the list is loaded again.
  await expect(
    page
      .getByRole('article', { name: 'Fix login' })
      .getByRole('button', { name: 'State: Active. Change' }),
  ).toBeVisible();
});

test('Today: hours on two tasks', async ({ page }) => {
  await open(page, '/my-work', 'Fix login');
  await page.getByRole('button', { name: /of 8 hours logged today/ }).click();
  await page.getByLabel('Hours on Fix login').fill('1');
  await page.getByLabel('Hours on Implement search').fill('1');
  const log = page.getByRole('button', { name: 'Log 2 hours on 2 tasks' });
  expectAtMost(6, await requests(page, () => log.click(), /Logged 2h on 2 tasks/));
});

test('a task: state, hours, and comments on it and its story', async ({ page }) => {
  await open(page, '/my-work?item=101', 'Comments');
  const task = page.getByRole('dialog').first();
  await task.getByRole('button', { name: /^State:/ }).click();
  expectAtMost(4, await requests(page, () => moveTo(page, 'Resolved'), /#101 moved to/));

  await task.getByRole('textbox', { name: 'Hours to log' }).fill('1');
  const log = task.getByRole('button', { name: /^Log 1 hour/ });
  expectAtMost(4, await requests(page, () => log.click(), /Logged 1h on/));

  const send = task.getByRole('button', { name: 'Send comment' });
  await task.getByLabel('Comment on this task').fill('Seen');
  expectAtMost(5, await requests(page, () => send.click(), /Commented on this task/));
  await expect(task.getByText('Seen', { exact: true })).toHaveCount(1);

  await task.getByRole('button', { name: 'Edit or delete your comment' }).click();
  await page.getByRole('menuitem', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Your comment', { exact: true }).fill('Seen it');
  const save = page.getByRole('button', { name: 'Save comment' });
  expectAtMost(5, await requests(page, () => save.click(), /Comment changed/));

  await task.getByLabel('Comment on this task').click();
  await task.getByRole('button', { name: 'User Story', exact: true }).click();
  await task.getByLabel('Comment on the User Story').fill('Seen too');
  expectAtMost(5, await requests(page, () => send.click(), /Commented on the User/));
});

test('Sprint: a new task', async ({ page }) => {
  await open(page, '/sprint', 'Search experience');
  await page.getByRole('button', { name: 'Add a task to Search experience' }).click();
  await page.getByLabel('Title').fill('One more');
  const add = () => page.keyboard.press('Enter');
  expectAtMost(7, await requests(page, add, /#901/));
});
