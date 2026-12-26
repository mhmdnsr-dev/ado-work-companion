import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 } });

const section = (page: Page, name: string) => page.getByRole('region', { name });

async function openMenu(page: Page, id: number) {
  await page.goto(`/search?item=${id}`);
  await page.getByRole('button', { name: 'More actions' }).click({ timeout: 20_000 });
}

test('pins an item from its menu, and unpins it with undo', async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  await page.goto('/search');
  const pinned = section(page, 'Pinned');
  await expect(pinned.getByText(/^Nothing pinned yet/)).toBeVisible({ timeout: 20_000 });

  await openMenu(page, 201);
  await page.getByRole('menuitem', { name: 'Pin to Search' }).click();
  await expect(page.getByText('Pinned to the top of Search')).toBeVisible();
  await page.getByRole('button', { name: 'Close work item' }).click();
  const row = pinned.getByRole('button', { name: /^Open User Story 201/ });
  await expect(row).toBeVisible();

  // Kept on the device, and out of the way while searching.
  await page.reload();
  await expect(row).toBeVisible({ timeout: 20_000 });
  await page.getByRole('searchbox').fill('login');
  await expect(pinned).toHaveCount(0);
  await page.getByRole('searchbox').fill('');

  await pinned.getByRole('button', { name: /^Unpin/ }).click();
  await expect(row).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(row).toBeVisible();

  await openMenu(page, 201);
  await page.getByRole('menuitem', { name: 'Unpin from Search' }).click();
  await page.getByRole('button', { name: 'Close work item' }).click();
  await expect(pinned.getByText(/^Nothing pinned yet/)).toBeVisible();
});

test('lists what I opened, last first, without the pinned ones', async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
  for (const id of [101, 102, 201]) await openMenu(page, id);
  await page.getByRole('menuitem', { name: 'Pin to Search' }).click();
  await page.getByRole('button', { name: 'Close work item' }).click();
  const rows = section(page, 'Opened in this app').getByRole('button');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toHaveAccessibleName(/ 102: /);
  await expect(rows.nth(1)).toHaveAccessibleName(/ 101: /);
  // Not repeated in the list below.
  await expect(
    page.getByText('Your other recent items are all listed above.'),
  ).toBeVisible();
});

test('says when a pinned item is gone', async ({ page }) => {
  const store = await installAdoMocks(page);
  await configureMockConnection(page);
  await openMenu(page, 303);
  await page.getByRole('menuitem', { name: 'Pin to Search' }).click();
  await expect(page.getByText('Pinned to the top of Search')).toBeVisible();
  delete store[303];
  await page.goto('/search');
  const pinned = section(page, 'Pinned');
  await expect(pinned.getByText(/^Pinned item 303 was deleted/)).toBeVisible({
    timeout: 20_000,
  });
  await pinned.getByRole('button', { name: 'Unpin' }).click();
  await expect(pinned.getByText(/^Nothing pinned yet/)).toBeVisible();
});
