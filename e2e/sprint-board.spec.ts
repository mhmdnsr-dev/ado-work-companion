import { expect, test, type Locator, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';
import { BLAIR } from './support/mock-data';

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

/** A row on the phone's map, or a card on a computer. */
const card = (page: Page, id: number) =>
  page.getByRole('button', { name: new RegExp(`^(Open )?\\w+ ${id}:`) });
const column = (page: Page, name: string) => page.getByRole('heading', { name });
const chosen = (page: Page) => page.getByRole('region', { name: 'Chosen task' });

test.describe('sprint board on a phone', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('shows every title and state, and opens a task', async ({ page }) => {
    await openBoard(page);
    // Nothing in this sprint is resolved, so there's no column for it.
    for (const name of ['To do, 1', 'In progress, 1', 'Done, 0'])
      await expect(column(page, name)).toBeVisible();
    await expect(column(page, 'Resolved')).toHaveCount(0);
    const story = page.getByRole('region', { name: 'Search experience' });
    const row = story.getByRole('listitem').filter({ hasText: 'Implement search' });
    await expect(row.getByText('Implement search')).toBeVisible();
    await expect(row.getByRole('button')).toHaveAccessibleName(
      /^Task 101: Implement search, Active, 4 hours left/,
    );
    // Its hours stand under the name of its state.
    const middle = async (part: Locator) => {
      const box = (await part.boundingBox())!;
      return box.x + box.width / 2;
    };
    const block = row.locator('[data-slot=state-block]');
    await expect(block).toHaveText('4 h');
    expect(
      Math.abs((await middle(block)) - (await middle(column(page, 'In progress, 1')))),
    ).toBeLessThan(2);

    await card(page, 101).click();
    await expect(chosen(page).getByRole('heading')).toHaveText('Implement search');
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
    // The next block is one tap away, and a second tap closes it.
    await card(page, 102).click();
    await expect(chosen(page).getByRole('heading')).toHaveText('Fix login');
    await card(page, 102).click();
    await expect(chosen(page)).toHaveCount(0);

    await card(page, 101).click();
    await page.keyboard.press('Escape');
    await expect(chosen(page)).toHaveCount(0);
    await expect(card(page, 101)).toBeFocused();
    await card(page, 101).click();
    await chosen(page).getByRole('button', { name: 'Open' }).click();
    await expect(page).toHaveURL(/item=101/);
  });

  test('moves a task to another column, and undoes it', async ({ page }) => {
    const store = await openBoard(page);
    await card(page, 101).click();
    const move = chosen(page).getByRole('group', { name: 'Move to' });
    await expect(move.getByRole('button', { name: 'Active' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await move.getByRole('button', { name: 'Closed' }).click();

    await expect(column(page, 'Done, 1')).toBeVisible();
    await expect(column(page, 'In progress, 0')).toBeVisible();
    expect(store[101]!.fields['System.State']).toBe('Closed');

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(column(page, 'In progress, 1')).toBeVisible();
    expect(store[101]!.fields['System.State']).toBe('Active');
  });

  test('logs time from a row, and its slot fills', async ({ page }) => {
    await openBoard(page);
    const fill = card(page, 101).locator('[data-slot=hours-fill]');
    await expect(fill).toHaveCount(0);
    await card(page, 101).click();
    await chosen(page).getByRole('button', { name: 'Log time', exact: true }).click();
    await chosen(page).getByRole('button', { name: 'Log 1 hour' }).click();
    await expect(card(page, 101)).toHaveAccessibleName(/3 hours left/);
    await expect(fill).toHaveAttribute('style', /inset\(0(px)? 75% 0(px)? 0(px)?\)/);
    await expect(chosen(page).getByRole('group', { name: 'Move to' })).toBeVisible();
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

  test('never fills Resolved, whatever is logged', async ({ page }) => {
    await openBoard(page, (store) => {
      for (const id of [101, 102])
        store[id]!.fields['Microsoft.VSTS.Scheduling.CompletedWork'] = 2;
      store[102]!.fields['System.State'] = 'Resolved';
    });
    await expect(card(page, 101).locator('[data-slot=hours-fill]')).toHaveCount(1);
    await expect(card(page, 102).locator('[data-slot=hours-fill]')).toHaveCount(0);
  });

  test('shows several people together, and remembers them', async ({ page }) => {
    await openBoard(page);
    await page.getByRole('button', { name: /^Change team and members/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Sprint scope' });
    const person = (name: RegExp) => sheet.getByRole('checkbox', { name });
    await expect(person(/^Me/)).toBeChecked();
    await person(/^Blair Smith/).click();
    await expect(person(/^Me/)).toBeChecked();
    await expect(person(/^Blair Smith/)).toBeChecked();
    await sheet.getByRole('button', { name: 'Done' }).click();

    // Each task says whose it is.
    await expect(card(page, 303)).toHaveAccessibleName(/Blair Smith/);
    await expect(card(page, 101)).toHaveAccessibleName(/Alex Doe/);
    await page.reload();
    const scope = page.getByRole('button', { name: /Now .*, Me and Blair$/ });
    await expect(scope).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Progress', exact: true }).click();
    await expect(
      page.getByRole('region', { name: 'Sprint for you and Blair' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Board', exact: true }).click();
    await scope.click();
    await person(/^Me/).click();
    await page.keyboard.press('Escape');
    await expect(card(page, 303)).toBeVisible();
    await expect(card(page, 101)).toHaveCount(0);

    // Nobody ticked is everyone.
    await page.getByRole('button', { name: /^Change team and members/ }).click();
    await person(/^Blair Smith/).click();
    await expect(sheet.getByRole('button', { name: 'Everyone' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('keeps the one person an older version saved', async ({ page }) => {
    await installAdoMocks(page);
    await configureMockConnection(page);
    await page.evaluate(
      (value) => localStorage.setItem('ado.dashboardMember', value),
      JSON.stringify({
        organization: 'contoso',
        project: 'Mock Project',
        team: 'Team Alpha',
        memberId: BLAIR.id,
      }),
    );
    await page.goto('/sprint');
    await expect(
      page.getByRole('button', {
        name: 'Change team and members. Now Team Alpha, Blair Smith',
      }),
    ).toBeVisible({ timeout: 20_000 });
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

  test('draws big sprints in parts', async ({ page }) => {
    const store = await installAdoMocks(page);
    const ids = Array.from({ length: 75 }, (_, index) => 1000 + index);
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
    const cards = page.getByRole('button', { name: /^Task \d/ });
    await expect(cards).toHaveCount(60, { timeout: 20_000 });
    await page.getByRole('button', { name: 'Show more (15 left)' }).click();
    await expect(cards).toHaveCount(75);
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
