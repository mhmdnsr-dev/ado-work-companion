import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const BLAIR = { id: 'user-2', displayName: 'Blair Smith' };
const ALEX = { id: 'user-1', displayName: 'Alex Doe' };
const MENTION = '<a href="#" data-vss-mention="version:2.0,user-1">@Alex Doe</a>';
const hoursAgo = (hours: number) =>
  new Date(Date.now() - hours * 3_600_000).toISOString();

test.describe('inbox', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  async function open(page: Page) {
    const store = await installAdoMocks(page);
    store[101]!.comments = [
      {
        id: 1,
        text: `${MENTION} which <b>date</b> do we show?`,
        createdBy: BLAIR,
        createdDate: hoursAgo(3),
      },
      { id: 2, text: 'Build is green', createdBy: BLAIR, createdDate: hoursAgo(2) },
    ];
    store[102]!.comments = [
      { id: 1, text: `${MENTION} ok?`, createdBy: BLAIR, createdDate: hoursAgo(5) },
      { id: 2, text: 'Yes', createdBy: ALEX, createdDate: hoursAgo(4) },
    ];
    await configureMockConnection(page);
    await page.goto('/my-work');
    return store;
  }

  test('points at the comment that needs me, and clears once opened', async ({
    page,
  }) => {
    await open(page);
    const tabs = page.getByRole('navigation', { name: 'Primary' });
    // Only one is new: I already answered the other.
    await tabs.getByRole('link', { name: 'Inbox, 1 new' }).click({ timeout: 20_000 });

    const waiting = page.getByRole('button', { name: /^New\. Blair Smith/ });
    await expect(waiting).toContainText('@Alex Doe which date do we show?');
    await expect(waiting).not.toContainText('Build is green');
    // What waits for me is on top, and each message leads to its story too.
    const top = page.getByRole('list', { name: 'Waiting for your reply' });
    await expect(top.getByRole('listitem')).toHaveCount(1);
    await expect(top).toContainText('Implement search');
    await expect(
      page.getByRole('list', { name: 'Earlier' }).filter({ hasText: 'Fix login' }),
    ).toContainText('You replied');

    await top
      .getByRole('button', { name: 'Open the User Story: Search experience' })
      .click();
    await expect(page).toHaveURL(/\/inbox\?item=201&focus=comments/);
    await page.getByRole('button', { name: 'Close work item' }).click();

    await waiting.click();
    await expect(page).toHaveURL(/\/inbox\?item=101&focus=comments/);
    await expect(page.getByLabel('Comment on this task')).toBeFocused();
    await page.getByRole('button', { name: 'Close work item' }).click();
    await expect(tabs.getByRole('link', { name: 'Inbox', exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: /Implement search/ })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText('New.')).toHaveCount(0);
  });

  test('marks everything read at once', async ({ page }) => {
    await open(page);
    await page.goto('/inbox');
    await page.getByRole('button', { name: 'Mark all read' }).click({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Mark all read' })).toHaveCount(0);
    await expect(page.getByText('New.')).toHaveCount(0);
  });

  test('explains an empty Following tab', async ({ page }) => {
    await open(page);
    await page.route('**/_apis/wit/wiql**', (route) =>
      route.request().postData()?.includes('@Follows')
        ? route.fulfill({ json: { workItems: [] } })
        : route.fallback(),
    );
    await page.goto('/inbox');
    await page.getByRole('button', { name: 'Following' }).click({ timeout: 20_000 });
    await expect(page.getByText('You don’t follow anything yet')).toBeVisible();
  });
});
