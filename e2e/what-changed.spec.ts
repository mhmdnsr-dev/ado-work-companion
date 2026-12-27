import { expect, test, type Page } from '@playwright/test';

import {
  changeItem,
  configureMockConnection,
  installAdoMocks,
} from './support/ado-mocks';
import { ALEX } from './support/mock-data';

test.use({ viewport: { width: 360, height: 800 }, locale: 'en-US' });

const LINA = { id: 'user-lina', displayName: 'Lina Haddad' };
const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';

async function openMyWork(page: Page) {
  const store = await installAdoMocks(page);
  await configureMockConnection(page);
  await page.goto('/my-work');
  await expect(page.getByRole('button', { name: /Fix login/ }).first()).toBeVisible();
  // The first visit is where it starts keeping track.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('ado.seenItems')))
    .toContain('[101,1]');
  await expect(page.getByText(/changed by others/)).toHaveCount(0);
  return store;
}

const openTask = (page: Page) =>
  page.getByRole('button', { name: /^Open Task 101: Implement search/ });

test('marks what others changed until I open the task', async ({ page }) => {
  const store = await openMyWork(page);
  changeItem(store[101]!, LINA, { 'System.State': 'Resolved' });
  changeItem(store[101]!, LINA, { 'System.CommentCount': 1 });
  changeItem(store[101]!, ALEX, { [REMAINING]: 1 });
  changeItem(store[102]!, ALEX, { [REMAINING]: 1 });

  await page.reload();
  await expect(page.getByText('1 task changed by others')).toBeVisible();
  await expect(openTask(page)).toHaveAccessibleName(
    /Lina Haddad: Moved to Resolved, commented/,
  );

  await openTask(page).click();
  const news = page.getByRole('region', { name: 'Since you last looked' });
  await expect(news.getByRole('listitem')).toHaveCount(2);
  await expect(news).toContainText('Moved to Resolved');
  await expect(news).not.toContainText('Set 1 h left');

  await page.keyboard.press('Escape');
  await expect(news).toHaveCount(0);
  await expect(page.getByText(/^Lina Haddad: /)).toHaveCount(0);
  await page.reload();
  await expect(openTask(page)).toBeVisible();
  await openTask(page).click();
  await expect(page.getByRole('heading', { name: 'Comments' })).toBeVisible();
  await expect(news).toHaveCount(0);
});

test('shows a task given to me, and clears all marks at once', async ({ page }) => {
  const store = await openMyWork(page);
  store[103] = {
    ...structuredClone(store[102]!),
    id: 103,
    fields: {
      ...store[102]!.fields,
      'System.Id': 103,
      'System.Title': 'Check the address form',
      'System.AssignedTo': ALEX,
      'System.ChangedBy': LINA,
      'System.ChangedDate': new Date().toISOString(),
    },
  };
  changeItem(store[101]!, LINA, { 'System.CommentCount': 1 });
  await page.route('**/_apis/wit/wiql**', (route) =>
    route.fulfill({ json: { workItems: [{ id: 101 }, { id: 102 }, { id: 103 }] } }),
  );

  await page.getByRole('button', { name: 'Refresh' }).click();
  const line = page.getByText('2 tasks changed by others');
  await expect(line).toBeVisible();
  await expect(page.getByText('Lina Haddad: Assigned to you')).toBeVisible();

  await page.getByRole('button', { name: 'Mark as seen' }).click();
  await expect(line).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(line).toBeVisible();
});

test('my own changes in the app are never news', async ({ page }) => {
  await openMyWork(page);
  await openTask(page).click();
  await page.getByRole('textbox', { name: /^Comment on/ }).fill('Ready for a look.');
  await page.getByRole('button', { name: 'Send comment' }).click();
  await expect(page.getByText('Ready for a look.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Comments' })).toBeVisible();
  await expect(page.getByText(/since you last looked/i)).toHaveCount(0);
  await page.goto('/my-work');
  await expect(openTask(page)).toBeVisible();
  await expect(page.getByText(/changed by others/)).toHaveCount(0);
});
