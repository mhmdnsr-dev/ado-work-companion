import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 } });

async function open(page: Page, path = '/my-work') {
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.goto(path);
  // The first frame has a tab bar of its own, which is replaced.
  await page.waitForLoadState('networkidle');
}

test.describe('closing a sheet puts the focus back where it was', () => {
  for (const [name, path] of [
    ['State: Active. Change', '/my-work'],
    ['Log time, 4 h left', '/my-work'],
    ['Open Task 101: Implement search, Active, 4 hours left', '/my-work'],
    ['New work item', '/my-work'],
    ['Open menu', '/my-work'],
    ['Open filters', '/search'],
  ] as const)
    test(name, async ({ page }) => {
      await open(page, path);
      const opener = page.getByRole('button', { name, exact: true }).first();
      await opener.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(opener).toBeFocused();
    });

  test('a sheet opened from a menu goes back to the menu’s button', async ({ page }) => {
    await open(page);
    const actions = page.getByRole('button', { name: 'Actions for Fix login' });
    await actions.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: /log time/i }).press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(actions).toBeFocused();
  });

  test('a task opened by its address goes to the page', async ({ page }) => {
    await open(page, '/my-work?item=101');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByRole('main')).toBeFocused();
  });
});

test('the tab bar never covers what has the focus', async ({ page }) => {
  await open(page, '/settings');
  const bar = page.getByRole('navigation', { name: 'Primary' });
  await expect(bar).toBeVisible();
  const top = (await bar.boundingBox())!.y;
  for (let press = 0; press < 40; press += 1) {
    await page.keyboard.press('Tab');
    const bottom = await page.evaluate(() => {
      const active = document.activeElement;
      return active?.closest('main') ? active.getBoundingClientRect().bottom : 0;
    });
    expect(bottom).toBeLessThanOrEqual(top);
  }
});

test('the focus shows in high contrast mode', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/help');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus-visible')).toHaveCSS('outline-style', 'solid');
});

test('the hours slider says what its number means', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Log time, 4 h left' }).click();
  await expect(page.getByRole('slider', { name: 'Choose hours' })).toHaveAttribute(
    'aria-valuetext',
    /hour/,
  );
});

test('a field with an error is read together with it', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Connect', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Organization' }),
  ).toHaveAccessibleDescription(/Organization is required/);
});
