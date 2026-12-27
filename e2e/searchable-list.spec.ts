import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

async function openCreateForm(page: Page) {
  await configureMockConnection(page);
  await page.goto('/my-work?open=new-task');
  const form = page.getByRole('dialog', { name: 'New work item' });
  await expect(form).toBeVisible({ timeout: 20_000 });
  return form;
}

test('chooses several items to link with the keyboard', async ({ page }) => {
  await installAdoMocks(page);
  await page.route('**/_apis/wit/workitemrelationtypes**', (route) =>
    route.fulfill({
      json: {
        count: 1,
        value: [
          {
            name: 'Related',
            referenceName: 'System.LinkTypes.Related',
            attributes: { usage: 'workItemLink', enabled: true },
          },
        ],
      },
    }),
  );
  const form = await openCreateForm(page);
  await form.getByRole('button', { name: /^More options/ }).click();
  await form.getByRole('combobox', { name: 'Link type: No link' }).click();
  await page.getByRole('option', { name: 'Related' }).click();

  await form.getByRole('combobox', { name: /^Work items to link/ }).click();
  const list = page.getByRole('listbox', { name: 'Work items to link' });
  await expect(list).toHaveAttribute('aria-multiselectable', 'true');
  await expect(list.getByRole('option')).toHaveCount(2);
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(list.getByRole('option', { selected: true })).toHaveCount(2);

  await page.keyboard.press('Escape');
  await expect(
    form.getByRole('combobox', { name: 'Work items to link: 2 selected' }),
  ).toBeFocused();
});

test('says so when there is nothing to choose', async ({ page }) => {
  await installAdoMocks(page);
  const form = await openCreateForm(page);
  await form.getByRole('button', { name: /^More options/ }).click();
  await form.getByRole('combobox', { name: 'Link type: No link' }).click();
  await expect(page.getByRole('status').getByText('No link types')).toBeVisible();
});
