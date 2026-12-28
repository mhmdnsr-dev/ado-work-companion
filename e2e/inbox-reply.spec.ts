import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 } });

const BLAIR = { id: 'user-2', displayName: 'Blair Smith' };
const MENTION = '<a href="#" data-vss-mention="version:2.0,user-1">@Alex Doe</a>';

async function open(page: Page) {
  const store = await installAdoMocks(page);
  store[101]!.comments = [
    {
      id: 1,
      text: `${MENTION} which date do we show?`,
      createdBy: BLAIR,
      createdDate: new Date(Date.now() - 3 * 3_600_000).toISOString(),
    },
  ];
  await configureMockConnection(page);
  await page.goto('/inbox');
  return store;
}

const replyButton = (page: Page) =>
  page.getByRole('button', { name: 'Reply to Blair Smith' });
const sheet = (page: Page) => page.getByRole('dialog', { name: 'Reply to Blair Smith' });

test('answers a mention from the Inbox, naming its author', async ({ page }) => {
  const store = await open(page);
  await replyButton(page).click({ timeout: 20_000 });
  await expect(sheet(page)).toContainText('which date do we show?');

  const box = sheet(page).getByRole('textbox');
  await expect(box).toBeFocused();
  await expect(box).toHaveValue('@Blair Smith ');
  // Only the name: nothing to send yet.
  const send = sheet(page).getByRole('button', { name: 'Send comment' });
  await expect(send).toBeDisabled();
  await page.keyboard.type('The departure date.');
  await expect(box).toHaveValue('@Blair Smith The departure date.');
  await send.click();

  await expect(sheet(page)).toHaveCount(0);
  // Answered, so it no longer waits.
  await expect(page.getByRole('list', { name: 'Earlier' })).toContainText('You replied');
  await expect(page.getByText('Nothing is waiting for your reply')).toBeVisible();
  await expect(page.getByText('New.')).toHaveCount(0);
  await expect(replyButton(page)).toHaveCount(0);
  expect(store[101]!.comments).toHaveLength(2);
  const sent = store[101]!.comments!.at(-1)!.text;
  expect(sent).toContain('user-2');
  expect(sent).toContain('The departure date.');
});

test('keeps the text when sending fails, and shares it with the task screen', async ({
  page,
}) => {
  await open(page);
  await page.route('**/workItems/101/comments**', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 500, json: { message: 'Server is busy' } })
      : route.fallback(),
  );
  await replyButton(page).click({ timeout: 20_000 });
  await page.keyboard.type('Tomorrow');
  await sheet(page).getByRole('button', { name: 'Send comment' }).click();
  await expect(sheet(page).getByRole('textbox')).toHaveValue('@Blair Smith Tomorrow');
  await expect(sheet(page).getByRole('button', { name: 'Send comment' })).toBeEnabled();

  await sheet(page).getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: /^New\. Blair Smith/ }).click();
  await expect(page.getByLabel('Comment on this task')).toHaveValue(
    '@Blair Smith Tomorrow',
  );
});

test('leaves nothing behind when closed without writing', async ({ page }) => {
  await open(page);
  await replyButton(page).click({ timeout: 20_000 });
  await sheet(page).getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: /^New\. Blair Smith/ }).click();
  await expect(page.getByLabel('Comment on this task')).toHaveValue('');
});

test('does not name anyone when answering something I follow', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Following' }).click({ timeout: 20_000 });
  await replyButton(page).first().click();
  await expect(sheet(page).getByRole('textbox')).toHaveValue('');
});
