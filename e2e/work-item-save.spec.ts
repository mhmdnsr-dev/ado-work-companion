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

async function openTask(page: Page) {
  await configureMockConnection(page);
  await page.goto('/search?item=101');
  const sheet = page.getByRole('dialog').first();
  await expect(sheet.getByRole('button', { name: /^State:/ })).toBeVisible({
    timeout: 20_000,
  });
  return sheet;
}

test.describe('saving a work item', () => {
  test('sends only what changed and keeps description formatting', async ({ page }) => {
    const store = await installAdoMocks(page);
    store[101]!.fields['System.Description'] = RICH;
    const patches = recordPatches(page);
    const sheet = await openTask(page);

    await sheet.getByRole('button', { name: /^Details/ }).click();
    await expect(sheet.getByText(/can only be edited in/)).toBeVisible();
    await sheet.getByLabel('Title').fill('Implement fast search');
    await sheet.getByRole('button', { name: 'Save changes' }).click();

    await expect(page.getByText('Saved #101')).toBeVisible();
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
    const sheet = await openTask(page);

    store[101]!.fields[REMAINING] = 9;
    store[101]!.rev += 1;
    await sheet.getByRole('button', { name: 'Log 1 hour' }).click();

    await expect(page.getByText(/Someone else changed this work item/)).toBeVisible();
    await expect(sheet.getByText('hours, then 8 left')).toBeVisible();
    expect(store[101]!.fields[REMAINING]).toBe(9);
  });

  test('saves over unrelated changes without asking', async ({ page }) => {
    const store = await installAdoMocks(page);
    const sheet = await openTask(page);

    store[101]!.fields['System.Tags'] = 'reviewed';
    store[101]!.rev += 1;
    await sheet.getByRole('button', { name: 'Log 1 hour' }).click();

    await expect(page.getByText('Logged 1h on #101 · 3h remaining')).toBeVisible();
    expect(store[101]!.fields['System.Tags']).toBe('reviewed');
  });

  test('keeps typed edits when the save conflicts, then saves on request', async ({
    page,
  }) => {
    const store = await installAdoMocks(page);
    const sheet = await openTask(page);
    await sheet.getByRole('button', { name: /^Details/ }).click();
    const title = sheet.getByLabel('Title');
    await title.fill('My title');

    store[101]!.fields['System.Title'] = 'Their title';
    store[101]!.rev += 1;
    await sheet.getByRole('button', { name: 'Save changes' }).click();

    await expect(page.getByText(/Your edits are still here/)).toBeVisible();
    await expect(title).toHaveValue('My title');
    expect(store[101]!.fields['System.Title']).toBe('Their title');

    await sheet.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Saved #101')).toBeVisible();
    expect(store[101]!.fields['System.Title']).toBe('My title');
  });

  test('explains the newest activity of a long history', async ({ page }) => {
    const store = await installAdoMocks(page);
    store[101]!.rev = 45;
    const requested: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/revisions'))
        requested.push(new URL(request.url()).searchParams.get('$skip') ?? '');
    });
    const sheet = await openTask(page);
    expect(requested).toEqual([]);
    await sheet.getByRole('button', { name: 'History' }).click();
    await expect(sheet.getByText('Updated links or other fields')).toHaveCount(10);
    expect(requested).toEqual(['34']);
  });
});
