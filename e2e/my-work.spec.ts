import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';
const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';

test.describe('My Work', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  async function open(page: Page, change?: (store: Store) => void) {
    const store = await installAdoMocks(page);
    change?.(store);
    await configureMockConnection(page);
    await page.goto('/my-work');
    await expect(page.getByRole('heading', { name: 'Current tasks' })).toBeAttached({
      timeout: 20_000,
    });
    return store;
  }
  type Store = Awaited<ReturnType<typeof installAdoMocks>>;

  test('leads with started work and groups the rest by story', async ({ page }) => {
    await open(page);
    const card = page.getByRole('article', { name: 'Implement search' });
    await expect(page.getByRole('region', { name: 'Search experience' })).toContainText(
      'Implement search',
    );
    await expect(card).toContainText('4 h left');

    const story = page.getByRole('region', { name: 'Authentication' });
    await expect(story.getByRole('button', { name: /^Open Bug 102/ })).toBeVisible();
    // What isn't started says so, and what is started needs no heading.
    await expect(
      story
        .getByRole('list', { name: 'Up next' })
        .getByRole('button', { name: /^Open Bug 102/ }),
    ).toBeVisible();
    await expect(story.getByRole('heading', { name: 'Up next' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Up next' })).toHaveCount(1);
    await expect(page.getByText('2 tasks, 6 h left')).toBeVisible();
    // Other people's tasks under my stories stay out.
    await expect(page.getByText('QA search')).toHaveCount(0);
  });

  test('gives each story its own colour and keeps it', async ({ page }) => {
    await open(page);
    const tones = () =>
      page
        .locator('section[data-tone]')
        .evaluateAll((all) => all.map((one) => one.getAttribute('data-tone')));
    const first = await tones();
    expect(new Set(first).size).toBe(first.length);
    expect(first.length).toBeGreaterThan(1);
    await page.reload();
    await expect(page.getByRole('article')).toBeVisible();
    expect(await tones()).toEqual(first);
  });

  test('logs time from the card and can undo it', async ({ page }) => {
    const store = await open(page);
    await page.getByRole('button', { name: 'Log time', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: 'Log time' });
    await sheet.getByRole('slider', { name: 'Choose hours' }).press('ArrowRight');
    await expect(sheet.getByText('leaves 2.5 h')).toBeVisible();
    await sheet.getByRole('button', { name: 'Log 1.5 hours' }).click();

    await expect(sheet).toBeHidden();
    await expect(page.getByText('Logged 1.5h on #101 · 2.5h remaining')).toBeVisible();
    await expect(page.getByRole('article')).toContainText('2.5 h left');

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('article')).toContainText('4 h left');
    expect(store[101]!.fields[REMAINING]).toBe(4);
    expect(store[101]!.fields[COMPLETED]).toBeUndefined();
  });

  test('blocks impossible hours and explains an over-run', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Log time', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: 'Log time' });
    const hours = sheet.getByLabel('Hours to log');
    await hours.fill('abc');
    await expect(sheet.getByText('Enter a number of hours.')).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Log time' })).toBeDisabled();
    await hours.fill('5');
    await expect(sheet.getByText('Only 4 h left on this task')).toBeVisible();
    await expect(sheet.getByText('1 h over', { exact: true })).toBeVisible();
    await sheet.getByLabel(/Hours left after logging/).fill('2');
    await expect(sheet.getByText('leaves 2 h', { exact: true })).toBeVisible();
    await sheet.getByRole('button', { name: 'Log 5 hours' }).click();
    await expect(page.getByText('Logged 5h on #101 · 2h remaining')).toBeVisible();
  });

  test('moves state from the card', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'State: Active. Change' }).click();
    const sheet = page.getByRole('dialog', { name: 'Move to' });
    await expect(sheet.getByRole('button', { name: 'Active' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(sheet.getByRole('button', { name: 'Removed' })).toHaveCount(0);
    await sheet.getByRole('button', { name: 'Closed' }).click();
    await expect(page.getByText('#101 moved to Closed')).toBeVisible();
    await expect(page.getByText(/None in progress/)).toBeVisible();

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('article', { name: 'Implement search' })).toBeVisible();
  });

  test('opens the User Story ready to comment', async ({ page }) => {
    await open(page);
    await page
      .getByRole('button', { name: /^Comment on User Story: Search experience/ })
      .click();
    await expect(page).toHaveURL(/item=101&focus=story/);
    const sheet = page.getByRole('dialog', { name: 'Implement search' });
    await expect(sheet.getByLabel('Comment on the User Story')).toBeFocused();
    await expect(
      sheet.getByRole('heading', { name: 'Comments on the User Story' }),
    ).toBeInViewport();
  });

  test('keeps unstarted tasks from the sprint that just ended', async ({ page }) => {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();
    await open(page, (store) => {
      store[102]!.fields['System.IterationPath'] = 'Mock Project\\Sprint Before';
    });
    await page.route('**/classificationnodes/iterations**', (route) =>
      route.fulfill({
        json: {
          id: 1,
          name: 'Mock Project',
          structureType: 'iteration',
          children: [
            { id: 2, name: 'Sprint Current', attributes: { timeFrame: 'current' } },
            {
              id: 3,
              name: 'Sprint Before',
              attributes: { startDate: '2026-01-01T00:00:00Z', finishDate: yesterday },
            },
          ],
        },
      }),
    );
    await page.reload();
    const next = page.getByRole('region', { name: 'Current tasks' });
    await expect(
      next.getByRole('button', {
        name: /^Open Bug 102: Fix login, New, From Sprint Before/,
      }),
    ).toBeVisible();
    await expect(page.getByRole('region', { name: 'Other sprints' })).toContainText(
      'No tasks',
    );
  });

  test('never looks empty when all my work is in other sprints', async ({ page }) => {
    await open(page, (store) => {
      for (const id of [101, 102]) {
        store[id]!.fields['System.State'] = 'New';
        store[id]!.fields['System.IterationPath'] = 'Mock Project\\Sprint Future';
        delete store[id]!.fields[REMAINING];
      }
    });
    await expect(page.getByText(/^You have no open tasks in this sprint/)).toBeVisible();
    const toggle = page.getByRole('button', { name: /^Other sprints/ });
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    // Named by sprint, and no made-up "0 hours" for items without an estimate.
    await expect(
      page.getByRole('button', {
        name: 'Open Task 101: Implement search, New, Sprint Future',
        exact: true,
      }),
    ).toBeVisible();
    await toggle.click();
    await expect(page.getByRole('button', { name: /^Open Task 101/ })).toBeHidden();
  });
});
