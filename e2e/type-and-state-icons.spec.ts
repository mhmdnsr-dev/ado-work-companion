import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 } });

/** A team's own workflow: eleven states, nearly all "in progress" to Azure DevOps. */
const STATES = [
  ['New', 'Proposed'],
  ['Active', 'InProgress'],
  ['Resolved', 'InProgress'],
  ['Under Analysis', 'InProgress'],
  ['UI/UX', 'InProgress'],
  ['On Hold', 'InProgress'],
  ['Ready for Development', 'InProgress'],
  ['Pending', 'InProgress'],
  ['Ready for UAT', 'InProgress'],
  ['Deployed', 'InProgress'],
  ['Carried Over', 'InProgress'],
  ['Closed', 'Completed'],
];

async function open(page: Page, path: string) {
  await installAdoMocks(page);
  await page.route('**/_apis/wit/workitemtypes/*/states**', (route) =>
    route.fulfill({
      json: {
        count: STATES.length,
        value: STATES.map(([name, category]) => ({ name, category })),
      },
    }),
  );
  await configureMockConnection(page);
  await page.goto(path);
}

test('gives every state of a long workflow its own icon', async ({ page }) => {
  await open(page, '/my-work?item=101');
  await page
    .getByRole('button', { name: /^State:/ })
    .last()
    .click({ timeout: 20_000 });
  const states = page.getByRole('dialog', { name: 'Move to' }).getByRole('listitem');
  await expect(states).toHaveCount(STATES.length);
  const icons = await states.evaluateAll((rows) =>
    rows.map((row) => row.querySelector('svg')!.innerHTML),
  );
  expect(new Set(icons).size).toBe(STATES.length);
});

test('shows a team’s own type with its icon from Azure DevOps', async ({ page }) => {
  await open(page, '/my-work?item=201');
  const children = page.getByRole('region', { name: /^Child items/ });
  const meeting = children.getByRole('button', { name: /Search sync meeting/ });
  await expect(meeting.locator('.lucide-headphones')).toBeVisible({ timeout: 20_000 });
  await meeting.click();
  await expect(page.locator('header .lucide-headphones').last()).toBeVisible();
});
