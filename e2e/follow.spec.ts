import { expect, test } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 } });

test.beforeEach(async ({ page }) => {
  await installAdoMocks(page);
  await configureMockConnection(page);
});

test('follows from the task screen, says emails will come, and undoes it', async ({
  page,
}) => {
  await page.goto('/search?item=101');
  const follow = page.getByRole('button', { name: 'Follow', exact: true });
  await follow.click({ timeout: 20_000 });
  const following = page.getByRole('button', { name: 'Following', exact: true });
  await expect(following).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/Azure DevOps emails you/)).toBeVisible();

  // Kept in Azure DevOps, not on the screen.
  await page.reload();
  await expect(following).toBeVisible({ timeout: 20_000 });
  await following.click();
  await expect(page.getByText('Stopped following #101')).toBeVisible();
  await expect(follow).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(following).toBeVisible();
});

test('follows a User Story, and a task from its row menu', async ({ page }) => {
  await page.goto('/search?item=201');
  await page.getByRole('button', { name: 'Follow', exact: true }).click({
    timeout: 20_000,
  });
  await expect(page.getByText('Following #201')).toBeVisible();

  await page.goto('/my-work');
  const actions = page.getByRole('button', { name: 'Actions for Fix login' });
  await actions.click({ timeout: 20_000 });
  await page.getByRole('menuitem', { name: 'Follow' }).click();
  await expect(page.getByText('Following #102', { exact: true })).toBeVisible();
  // Tapping while the menu still fades out would only close it.
  await expect(page.getByRole('menu')).toHaveCount(0);
  await actions.click();
  await expect(page.getByRole('menuitem', { name: 'Stop following' })).toBeVisible();
});

test('explains the missing permission instead of failing silently', async ({ page }) => {
  await page.route('**/_apis/notification/subscriptions**', (route) =>
    route.fulfill({ status: 403, json: { message: 'TF400813: not authorized' } }),
  );
  await page.goto('/search?item=101');
  const follow = page.getByRole('button', { name: 'Follow', exact: true });
  await follow.click({ timeout: 20_000 });
  await expect(page.getByText(/needs the Notifications permission/)).toBeVisible();
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
});
