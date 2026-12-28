import { expect, test } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

for (const width of [768, 1024, 1280])
  test(`the bar at the top holds every page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await installAdoMocks(page);
    await configureMockConnection(page);
    await page.goto('/my-work');

    const bar = page.getByRole('navigation', { name: 'Main' });
    for (const name of [
      /^My Work/,
      /^Inbox/,
      /^Search/,
      /^Sprint/,
      /^Queries/,
      'Settings',
      'Help & About',
    ])
      await expect(bar.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
    await expect(bar.getByRole('link', { name: /^My Work/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(bar.getByRole('button', { name: 'Change theme' })).toBeInViewport({
      ratio: 1,
    });
    await expect(bar.getByRole('button', { name: /^Account/ })).toBeInViewport({
      ratio: 1,
    });
    const sideways = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return scrollWidth - clientWidth;
    });
    expect(sideways).toBeLessThanOrEqual(0);
  });

test('the account says what the app is connected to', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.goto('/my-work');

  await page.getByRole('button', { name: /^Account/ }).click();
  const account = page.getByRole('dialog', { name: 'Account' });
  await expect(account.getByText(/^API /)).toBeVisible();
  await expect(account.getByText('Token saved')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(account).toBeHidden();
});
