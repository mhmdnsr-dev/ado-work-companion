import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.describe('row quick actions', () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true });

  async function open(page: Page) {
    const store = await installAdoMocks(page);
    await configureMockConnection(page);
    await page.goto('/my-work');
    const row = page.getByRole('button', { name: /^Open Bug 102/ });
    await expect(row).toBeVisible({ timeout: 20_000 });
    return { store, row };
  }

  /** Drags with real touch input, so the browser's own scrolling takes part. */
  async function drag(
    page: Page,
    row: ReturnType<Page['getByRole']>,
    by: { x?: number; y?: number },
    from?: number,
  ) {
    const box = (await row.boundingBox())!;
    const x = from ?? box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const client = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', step = 0) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd'
            ? []
            : [
                {
                  x: x + ((by.x ?? 0) * step) / 8,
                  y: y + ((by.y ?? 0) * step) / 8,
                },
              ],
      });
    await send('touchStart');
    for (let step = 1; step <= 8; step += 1) await send('touchMove', step);
    await send('touchEnd');
  }

  test('swiping opens the action without changing anything', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Real touches need Chromium');
    const { store, row } = await open(page);
    await drag(page, row, { x: 110 });
    const move = page.getByRole('dialog', { name: 'Move to' });
    await expect(move).toBeVisible();
    await expect(page).toHaveURL(/\/my-work$/);
    expect(store[102]!.rev).toBe(1);
    await move.getByRole('button', { name: 'Close', exact: true }).click();

    await drag(page, row, { x: -110 });
    const log = page.getByRole('dialog', { name: 'Log time' });
    await log.getByRole('button', { name: 'Log 1 hour' }).click();
    await expect(page.getByText('Logged 1h on #102 · 1h remaining')).toBeVisible();
  });

  test('ignores short, vertical, and edge drags, and still opens on tap', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Real touches need Chromium');
    const { row } = await open(page);
    await drag(page, row, { x: 50 });
    await drag(page, row, { x: 30, y: -120 });
    await drag(page, row, { x: 120 }, 10);
    await page.waitForTimeout(400);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/\/my-work$/);

    await row.tap();
    await expect(page.getByRole('dialog', { name: 'Fix login' })).toBeVisible();
  });

  test('offers the same actions from a menu, with the keyboard', async ({ page }) => {
    const { store } = await open(page);
    const menu = page.getByRole('button', { name: 'Actions for Fix login' });
    await menu.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem')).toHaveText([
      'Log time',
      'Start timer',
      'Move to',
      'Comment',
      'Follow',
    ]);
    await expect(page.getByRole('menuitem', { name: 'Log time' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    // The menu moves focus a tick after the key press.
    await expect(page.getByRole('menuitem', { name: 'Start timer' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Move to' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page
      .getByRole('dialog', { name: 'Move to' })
      .getByRole('button', { name: 'Active' })
      .click();
    await expect(page.getByText('#102 moved to Active')).toBeVisible();
    await expect(
      page
        .getByRole('article', { name: 'Fix login' })
        .getByRole('button', { name: 'State: Active. Change' }),
    ).toBeVisible();
    expect(store[102]!.fields['System.State']).toBe('Active');
  });

  test('comments from the menu', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Actions for Fix login' }).tap();
    await page.getByRole('menuitem', { name: 'Comment' }).tap();
    await expect(page).toHaveURL(/item=102&focus=comments/);
    await expect(page.getByLabel('Comment on this bug')).toBeFocused();
  });
});
