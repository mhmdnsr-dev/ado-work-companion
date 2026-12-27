import { readFileSync } from 'node:fs';

import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const { shortcuts } = JSON.parse(readFileSync('public/manifest.json', 'utf8')) as {
  shortcuts: Array<{ name: string; url: string; icons: Array<{ src: string }> }>;
};

/** What each shortcut must show. A new one without an entry here fails. */
const OPENS: Record<string, (page: Page) => Promise<void>> = {
  'Log time': async (page) => {
    const sheet = page.getByRole('dialog', { name: 'Today' });
    // The started task is offered, and the rest stays behind its button.
    await expect(sheet.getByLabel('Hours on Implement search')).toBeVisible();
    await expect(sheet.getByText('You have no open tasks')).toHaveCount(0);
  },
  'New task': async (page) => {
    const form = page.getByRole('dialog', { name: 'New work item' });
    await expect(form.getByLabel('Title')).toBeFocused();
    await expect(form.getByRole('combobox', { name: 'Task' })).toBeVisible();
    await expect(
      form.getByRole('button', { name: /^More options.*Sprint Current/ }),
    ).toBeVisible();
  },
  'Sprint board': async (page) => {
    await expect(page.getByRole('heading', { name: /^In progress/ })).toBeVisible();
  },
  'My Work': async (page) => {
    await expect(page.getByRole('heading', { name: 'Current tasks' })).toBeVisible();
  },
};

test.describe('app icon shortcuts', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  for (const { name, url, icons } of shortcuts)
    test(`${name} opens straight away`, async ({ page }) => {
      await installAdoMocks(page);
      await configureMockConnection(page);
      expect((await page.request.get(icons[0]!.src)).ok()).toBe(true);
      await page.goto(url);
      await expect(page.locator('main')).toBeVisible({ timeout: 20_000 });
      await OPENS[name]!(page);
      // Once only: a refresh shows the plain screen.
      await expect(page).not.toHaveURL(/open=/);
      await page.reload();
      await expect(page.locator('main')).toBeVisible({ timeout: 20_000 });
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
});
