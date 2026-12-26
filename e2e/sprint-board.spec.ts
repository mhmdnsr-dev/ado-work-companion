import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

type Store = Awaited<ReturnType<typeof installAdoMocks>>;

async function openBoard(page: Page, change?: (store: Store) => void) {
  const store = await installAdoMocks(page);
  change?.(store);
  await configureMockConnection(page);
  await page.goto('/sprint');
  await expect(page.getByRole('button', { name: 'Everyone', exact: true })).toBeVisible({
    timeout: 20_000,
  });
  return store;
}

const card = (page: Page, id: number) =>
  page.getByRole('button', { name: new RegExp(`^Open \\w+ ${id}:`) });

test.describe('sprint board on a phone', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('shows my work one column at a time, under its User Story', async ({ page }) => {
    await openBoard(page);
    const columns = page.getByRole('group', { name: 'Column' });
    await expect(columns.getByRole('button', { name: 'In progress, 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    // Nothing in this sprint is resolved, so there's no column for it.
    await expect(columns.getByRole('button')).toHaveCount(3);
    const story = page.getByRole('region', { name: 'Search experience' });
    await expect(story.getByRole('button', { name: /^Open Task 101/ })).toBeVisible();

    await columns.getByRole('button', { name: 'To do, 1' }).click();
    await expect(card(page, 102)).toBeVisible();
    await expect(card(page, 101)).toHaveCount(0);

    await columns.getByRole('button', { name: 'Done, 0' }).click();
    await expect(page.getByText('Nothing in Done.')).toBeVisible();
  });

  test('moves a task to another column, and undoes it', async ({ page }) => {
    const store = await openBoard(page);
    await page.getByRole('button', { name: /^Move Task 101/ }).click();
    await page
      .getByRole('dialog', { name: 'Move to' })
      .getByRole('button', { name: 'Closed' })
      .click();

    const columns = page.getByRole('group', { name: 'Column' });
    await expect(columns.getByRole('button', { name: 'Done, 1' })).toBeVisible();
    await expect(columns.getByRole('button', { name: 'In progress, 0' })).toBeVisible();
    expect(store[101]!.fields['System.State']).toBe('Closed');

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(columns.getByRole('button', { name: 'In progress, 1' })).toBeVisible();
    expect(store[101]!.fields['System.State']).toBe('Active');
  });

  test('switches between me and everyone in one tap, and remembers it', async ({
    page,
  }) => {
    await openBoard(page);
    const everyone = page.getByRole('button', { name: 'Everyone', exact: true });
    await expect(everyone).toHaveAttribute('aria-pressed', 'false');
    await everyone.click();
    await expect(card(page, 303)).toHaveAccessibleName(/Blair Smith/);
    await page.reload();
    await expect(everyone).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
    await everyone.click();
    await expect(card(page, 303)).toHaveCount(0);
    await expect(card(page, 101)).toBeVisible();
  });

  test('keeps the view in the address, and works when the charts fail', async ({
    page,
  }) => {
    let asked = 0;
    await page.route('**/api/analytics/**', (route) => {
      asked += 1;
      return route.fulfill({ status: 400, json: { message: 'Broken' } });
    });
    await openBoard(page);
    await expect(card(page, 101)).toBeVisible();
    expect(asked).toBe(0);
    await page.getByRole('button', { name: 'Progress', exact: true }).click();
    await expect(page).toHaveURL(/view=progress/);
    await expect(
      page.getByRole('region', { name: 'Your sprint', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Board', exact: true }).click();
    await expect(page).toHaveURL(/\/sprint$/);
    await expect(card(page, 101)).toBeVisible();
  });

  test('draws big columns in parts', async ({ page }) => {
    const store = await installAdoMocks(page);
    const ids = Array.from({ length: 45 }, (_, index) => 1000 + index);
    for (const id of ids)
      store[id] = {
        ...store[101]!,
        id,
        fields: { ...store[101]!.fields, 'System.Id': id, 'System.Title': `Task ${id}` },
      };
    await page.route('**/teamsettings/iterations/*/workitems**', (route) =>
      route.fulfill({
        json: { workItemRelations: [201, ...ids].map((id) => ({ target: { id } })) },
      }),
    );
    await configureMockConnection(page);
    await page.goto('/sprint');
    const cards = page.getByRole('button', { name: /^Open Task/ });
    await expect(cards).toHaveCount(30, { timeout: 20_000 });
    await page.getByRole('button', { name: 'Show more (15 left)' }).click();
    await expect(cards).toHaveCount(45);
  });
});

test.describe('sprint board on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('shows every column side by side, with a row per User Story', async ({ page }) => {
    await openBoard(page, (store) => {
      store[303]!.fields['System.State'] = 'Resolved';
    });
    await page.getByRole('button', { name: 'Everyone', exact: true }).click();
    for (const name of [/^To do/, /^In progress/, /^Resolved/, /^Done/])
      await expect(page.getByRole('heading', { name })).toBeVisible();
    const story = page.getByRole('region', { name: 'Authentication' });
    await expect(
      story
        .getByRole('list', { name: 'Resolved' })
        .getByRole('button', { name: /^Open/ }),
    ).toHaveAccessibleName(/^Open Bug 303/);
    await expect(
      story.getByRole('list', { name: 'To do' }).getByRole('listitem'),
    ).toHaveCount(2);

    // The column names stay in view further down.
    await page.setViewportSize({ width: 1280, height: 420 });
    await story.getByRole('button', { name: /^Open Bug 303/ }).scrollIntoViewIfNeeded();
    await page.mouse.move(640, 300);
    await page.mouse.wheel(0, 300);
    await expect(page.getByRole('heading', { name: /^To do/ })).toBeInViewport();

    await card(page, 303).click();
    await expect(page).toHaveURL(/item=303/);
  });
});
