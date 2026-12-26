import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';
const RICH = '<h2>Steps</h2><ul><li>Open <b>search</b></li></ul>';

function recordPatches(page: Page) {
  const patches: Array<Array<{ op: string; path: string; value?: unknown }>> = [];
  page.on('request', (request) => {
    if (request.method() === 'PATCH') patches.push(request.postDataJSON());
  });
  return patches;
}

test.describe('saving a work item', () => {
  test('sends only what changed and keeps description formatting', async ({ page }) => {
    const store = await installAdoMocks(page);
    store[101]!.fields['System.Description'] = RICH;
    await configureMockConnection(page);
    const patches = recordPatches(page);
    await page.goto('/work-items?item=101');

    const sheet = page.getByRole('dialog', { name: 'Implement search' });
    await expect(sheet.getByText(/This description has formatting/)).toBeVisible({
      timeout: 20_000,
    });
    await sheet.getByLabel('Title').fill('Implement fast search');
    await sheet.getByRole('button', { name: 'Save changes' }).click();

    await expect(page.getByText('Updated #101')).toBeVisible();
    expect(patches).toEqual([
      [
        { op: 'test', path: '/rev', value: 1 },
        { op: 'add', path: '/fields/System.Title', value: 'Implement fast search' },
      ],
    ]);
    expect(store[101]!.fields['System.Description']).toBe(RICH);
  });

  test('does not overwrite hours someone else changed', async ({ page }) => {
    const store = await installAdoMocks(page);
    await configureMockConnection(page);
    await page.goto('/work-items?item=101');
    const quick = page.getByRole('region', { name: 'Quick update' });
    await quick.getByRole('button', { name: 'Add 1 hours' }).click({ timeout: 20_000 });

    store[101]!.fields[REMAINING] = 9;
    store[101]!.rev += 1;
    await quick.getByRole('button', { name: 'Log 1h' }).click();

    await expect(page.getByText(/Someone else changed this work item/)).toBeVisible();
    await expect(quick.getByText('Remaining 9h · Completed 0h')).toBeVisible();
    expect(store[101]!.fields[REMAINING]).toBe(9);
  });

  test('saves over unrelated changes without asking', async ({ page }) => {
    const store = await installAdoMocks(page);
    await configureMockConnection(page);
    await page.goto('/work-items?item=101');
    const quick = page.getByRole('region', { name: 'Quick update' });
    await expect(quick).toBeVisible({ timeout: 20_000 });

    store[101]!.fields['System.Tags'] = 'reviewed';
    store[101]!.rev += 1;
    await quick.getByRole('button', { name: 'Add 2 hours' }).click();
    await quick.getByRole('button', { name: 'Log 2h' }).click();

    await expect(page.getByText('Logged 2h on #101 · 2h remaining')).toBeVisible();
    expect(store[101]!.fields['System.Tags']).toBe('reviewed');
  });

  test('keeps typed edits when the save conflicts', async ({ page }) => {
    const store = await installAdoMocks(page);
    await configureMockConnection(page);
    await page.goto('/work-items?item=101');
    const title = page.getByRole('dialog').getByLabel('Title');
    await title.fill('My title', { timeout: 20_000 });

    store[101]!.fields['System.Title'] = 'Their title';
    store[101]!.rev += 1;
    await page.getByRole('button', { name: 'Save changes' }).click();

    await expect(page.getByText(/Your edits are still here/)).toBeVisible();
    await expect(title).toHaveValue('My title');
    expect(store[101]!.fields['System.Title']).toBe('Their title');
  });

  test('shows the newest activity of a long history', async ({ page }) => {
    const store = await installAdoMocks(page);
    store[101]!.rev = 45;
    await configureMockConnection(page);
    await page.goto('/work-items?item=101');

    const sheet = page.getByRole('dialog');
    await expect(sheet.getByText(/^Revision 45/)).toBeVisible({ timeout: 20_000 });
    await expect(sheet.getByText(/^Revision 38/)).toBeVisible();
    await expect(sheet.getByText(/^Revision 37/)).toHaveCount(0);
  });
});
