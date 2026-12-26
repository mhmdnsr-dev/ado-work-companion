import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

const BLAIR = { id: 'user-2', displayName: 'Blair Smith' };

test.use({ viewport: { width: 360, height: 800 } });

async function open(page: Page) {
  const store = await installAdoMocks(page);
  store[101]!.comments = [
    {
      id: 7,
      text: 'It is on staging',
      createdBy: BLAIR,
      createdDate: '2026-01-05',
      reactions: { like: [BLAIR] },
    },
  ];
  store[201]!.comments = [
    { id: 8, text: 'Design is final', createdBy: BLAIR, createdDate: '2026-01-05' },
  ];
  await configureMockConnection(page);
  await page.goto('/search?item=101');
  await expect(page.getByText('It is on staging')).toBeVisible({ timeout: 20_000 });
  return store;
}

test('shows reactions, who gave them, and adds or removes mine', async ({ page }) => {
  const store = await open(page);
  const mine = () => Object.keys(store[101]!.comments![0]!.reactions ?? {});
  const like = page.getByRole('button', { name: 'Like, 1' });
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await like.click();
  const liked = page.getByRole('button', { name: 'Like, 2' });
  await expect(liked).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'React to Blair Smith’s comment' }).click();
  await expect(page.getByRole('list', { name: 'Who reacted' })).toContainText(
    'Blair Smith, You',
  );
  await page.getByRole('button', { name: 'Hooray', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Hooray, 1' })).toBeVisible();
  await expect.poll(mine).toEqual(['like', 'hooray']);

  // The saved state, not only what was shown at once.
  await page.reload();
  await expect(liked).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
  await liked.click();
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => store[101]!.comments![0]!.reactions!.like).toEqual([BLAIR]);
});

test('works on the User Story’s comments too', async ({ page }) => {
  const store = await open(page);
  await page.getByLabel('Comment on this task').click();
  await page.getByRole('button', { name: 'User Story', exact: true }).click();
  await expect(page.getByText('Design is final')).toBeVisible();
  await page.getByRole('button', { name: 'React to Blair Smith’s comment' }).click();
  await page.getByRole('button', { name: 'Heart', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Heart, 1' })).toBeVisible();
  await expect.poll(() => store[201]!.comments![0]!.reactions?.heart?.length).toBe(1);
});

test('takes the reaction back when it could not be saved', async ({ page }) => {
  await open(page);
  await page.route('**/reactions/like**', (route) =>
    route.fulfill({ status: 403, json: { message: 'No access' } }),
  );
  await page.getByRole('button', { name: 'Like, 1' }).click();
  await expect(page.getByText('Could not save your reaction')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Like, 1' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});
