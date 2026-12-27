import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.describe('quick add', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  async function open(page: Page, path: string, story: string) {
    const store = await installAdoMocks(page);
    await configureMockConnection(page);
    await page.goto(path);
    await page
      .getByRole('button', { name: `Add a task to ${story}` })
      .click({ timeout: 20_000 });
    const sheet = page.getByRole('dialog', { name: 'Add tasks' });
    await expect(sheet.getByLabel('Title')).toBeFocused();
    return { store, sheet };
  }

  test('adds tasks one after another, and the board shows them', async ({ page }) => {
    const { store, sheet } = await open(page, '/sprint', 'Search experience');
    await expect(sheet.getByText('Assigned to you, in Sprint Current')).toBeVisible();
    await sheet.getByLabel('Title').fill('Write the empty state');
    await sheet.getByLabel('Hours').fill('1.5');
    await sheet.getByLabel('Hours').press('Enter');
    await expect(sheet.getByText('#901 · 1.5 h')).toBeVisible();

    // Ready for the next one straight away.
    await expect(sheet.getByLabel('Title')).toBeFocused();
    await expect(sheet.getByLabel('Title')).toHaveValue('');
    await page.keyboard.type('Check it in dark mode');
    await page.keyboard.press('Enter');
    await expect(sheet.getByText('Added 2')).toBeVisible();

    expect(store[901]!.fields).toMatchObject({
      'System.WorkItemType': 'Task',
      'System.IterationPath': 'Mock Project\\Sprint Current',
      'System.AreaPath': 'Mock Project',
      'Microsoft.VSTS.Scheduling.RemainingWork': 1.5,
    });
    expect(store[901]!.relations[0]!.url).toMatch(/\/201$/);
    expect(store[902]!.fields).not.toHaveProperty(
      'Microsoft.VSTS.Scheduling.RemainingWork',
    );

    await sheet.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('heading', { name: 'To do, 3' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Task 901/ })).toBeVisible();
  });

  test('keeps the text when saving fails, and hands it to the full form', async ({
    page,
  }) => {
    await installAdoMocks(page);
    await page.route('**/_apis/wit/workitems/$Task**', (route) =>
      route.fulfill({ status: 400, json: { message: 'Activity cannot be empty.' } }),
    );
    await configureMockConnection(page);
    await page.goto('/my-work');
    await page
      .getByRole('button', { name: 'Add a task to Authentication' })
      .click({ timeout: 20_000 });
    const sheet = page.getByRole('dialog', { name: 'Add tasks' });
    await sheet.getByLabel('Title').fill('Rotate the keys');
    await sheet.getByLabel('Hours').fill('abc');
    await expect(sheet.getByRole('button', { name: 'Add task' })).toBeDisabled();
    await sheet.getByLabel('Hours').fill('2');
    await sheet.getByRole('button', { name: 'Add task' }).click();
    await expect(sheet.getByRole('alert')).toContainText('Not added.');
    await expect(sheet.getByLabel('Title')).toHaveValue('Rotate the keys');

    await sheet.getByRole('button', { name: 'More fields' }).click();
    const form = page.getByRole('dialog', { name: 'New work item' });
    await expect(form.getByLabel('Title')).toHaveValue('Rotate the keys');
    await expect(form.getByLabel('Hours estimate')).toHaveValue('2');
    await expect(form.getByText(/#202/).first()).toBeVisible();
  });

  test('adds from the story’s own screen', async ({ page }) => {
    const { sheet } = await open(page, '/search?item=202', 'Authentication');
    await sheet.getByLabel('Title').fill('Add a sign-out test');
    await sheet.getByRole('button', { name: 'Add task' }).click();
    await expect(sheet.getByText('#901')).toBeVisible();
    await sheet.getByRole('button', { name: 'Close' }).click();
    await expect(
      page
        .getByRole('region', { name: 'Child items' })
        .getByRole('button', { name: /Add a sign-out test/ }),
    ).toBeVisible();
  });
});
