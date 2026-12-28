import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';

type Store = Awaited<ReturnType<typeof installAdoMocks>>;

async function open(page: Page, path: string, change?: (store: Store) => void) {
  const store = await installAdoMocks(page);
  // Fresh, so only what a test changes is worth a nudge.
  for (const item of Object.values(store))
    item.fields['System.ChangedDate'] = new Date().toISOString();
  change?.(store);
  await configureMockConnection(page);
  await page.goto(path);
  return store;
}

test.describe('nudges for stuck work', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('offers to move a task with no hours left, until it is dismissed', async ({
    page,
  }) => {
    const store = await open(page, '/my-work', (items) => {
      items[101]!.fields[REMAINING] = 0;
    });
    const card = page.getByRole('article', { name: 'Implement search' });
    await card.getByRole('button', { name: 'No hours left. Move it?' }).click();
    const sheet = page.getByRole('dialog', { name: 'Move to' });
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: 'Close', exact: true }).click();

    await card.getByRole('button', { name: 'Dismiss: No hours left.' }).click();
    await expect(card.getByText('No hours left.')).toHaveCount(0);
    await page.reload();
    await expect(card).toBeVisible();
    await expect(card.getByText('No hours left.')).toHaveCount(0);

    // A new version of the item can be worth a new nudge.
    store[101]!.rev += 1;
    await page.reload();
    await expect(card.getByText('No hours left.')).toBeVisible();
  });

  test('points out quiet and blocked work, one line at a time', async ({ page }) => {
    await open(page, '/my-work', (items) => {
      items[101]!.fields['System.ChangedDate'] = new Date(
        Date.now() - 6.5 * 86_400_000,
      ).toISOString();
      items[102]!.fields['System.State'] = 'Active';
      items[102]!.fields['System.Tags'] = 'Blocked; UI';
      items[102]!.fields[REMAINING] = 0;
    });
    await page
      .getByRole('button', { name: 'Nothing changed for 6 days. Log time?' })
      .click();
    await expect(page.getByRole('dialog', { name: 'Log time' })).toBeVisible();
    await page.keyboard.press('Escape');

    const blocked = page.getByRole('article', { name: 'Fix login' });
    await expect(blocked.locator('[data-slot=nudge]')).toHaveCount(1);
    await blocked.getByRole('button', { name: 'Blocked. Add a comment?' }).click();
    await expect(page).toHaveURL(/item=102/);
  });

  test('marks my blocks on the board, not when looking at everyone', async ({ page }) => {
    await open(page, '/sprint', (items) => {
      items[101]!.fields[REMAINING] = 0;
    });
    const block = page.getByRole('button', { name: /^Task 101: .*needs a look$/ });
    await block.click({ timeout: 20_000 });
    await page.getByRole('button', { name: 'No hours left. Move it?' }).click();
    await expect(page.getByRole('button', { name: 'New', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Everyone', exact: true }).click();
    await expect(page.getByText('Sprint so far', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Task 101:/ })).toBeVisible();
    await expect(block).toHaveCount(0);
  });
});

test.describe('empty sections on My Work', () => {
  test('says why each one is empty', async ({ page }) => {
    await open(page, '/my-work', (items) => {
      items[102]!.fields['System.State'] = 'Active';
    });
    await expect(page.getByRole('heading', { name: 'Current tasks' })).toBeVisible();
    // Everything is started, so nothing is missing: only a way to add more.
    await expect(
      page.getByRole('button', { name: 'Add tasks from a template' }),
    ).toBeVisible();
    await expect(page.getByText(/no open tasks|Nothing left/)).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Other sprints' })).toContainText(
      'No tasks',
    );
  });
});

test.describe('mouse cursor', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (const path of [
    '/my-work',
    '/sprint',
    '/search',
    '/inbox',
    '/queries',
    '/settings',
  ])
    test(`shows a hand on everything clickable on ${path}`, async ({ page }) => {
      await open(page, path);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      await page.waitForLoadState('networkidle');
      const arrows = await page
        .locator('button:enabled, a[href], summary, [role=treeitem], [role=button]')
        .evaluateAll((elements) =>
          elements
            .filter((element) => element.checkVisibility())
            .filter((element) => {
              const { cursor } = getComputedStyle(element);
              // Safari calls the hand it shows on links "auto".
              return cursor !== 'pointer' && !(cursor === 'auto' && element.matches('a'));
            })
            .map((element) => element.outerHTML.slice(0, 120)),
        );
      expect(arrows).toEqual([]);
    });
});
