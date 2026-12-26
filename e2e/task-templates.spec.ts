import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';
import { CURRENT_SPRINT, FUTURE_SPRINT, WIQL_RESULT } from './support/mock-data';

test.use({ viewport: { width: 360, height: 800 } });

const TEMPLATE = {
  id: 't1',
  name: 'New screen',
  tasks: [
    { title: 'Build the screen', hours: 6 },
    { title: 'qa search', hours: 3 },
    { title: 'Code review', hours: null },
  ],
};

async function open(page: Page, templates: unknown[] = [], change?: () => Promise<void>) {
  const store = await installAdoMocks(page);
  // Stories for the picker, my tasks for everything else.
  await page.route('**/_apis/wit/wiql**', (route) => {
    const { query } = route.request().postDataJSON() as { query: string };
    const ids = query.includes(" IN ('User Story'") ? [201, 202] : [101, 102];
    return route.fulfill({
      json: { ...WIQL_RESULT, workItems: ids.map((id) => ({ id })) },
    });
  });
  await change?.();
  await configureMockConnection(page);
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('ado.taskTemplates'))
      localStorage.setItem('ado.taskTemplates', saved);
  }, JSON.stringify(templates));
  await page.goto('/sprint');
  await page
    .getByRole('button', { name: 'Add tasks from a template' })
    .click({ timeout: 20_000 });
  return store;
}

test('writes a template, edits it, and brings back a deleted one', async ({ page }) => {
  await open(page);
  await page
    .getByRole('dialog', { name: 'Task templates' })
    .getByRole('button', { name: 'New template' })
    .click();
  const editor = page.getByRole('dialog', { name: 'New template' });
  await editor.getByLabel('Name').fill('New screen');
  await editor.getByLabel('Tasks', { exact: true }).fill('Build it 6h\n- Review (1,5h)');
  await expect(editor.getByText('2 tasks, 7.5 h')).toBeVisible();

  // Closing by mistake doesn't lose the text.
  await editor.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Keep editing' }).click();

  await editor.getByRole('combobox', { name: /from a sprint/ }).click();
  await page.getByRole('option', { name: /Sprint Current/ }).click();
  await expect(editor.getByLabel('Tasks', { exact: true })).toHaveValue(
    'Build it 6h\n- Review (1,5h)\nImplement search 4h\nFix login 2h',
  );
  await editor.getByRole('button', { name: 'Save template' }).click();

  const list = page.getByRole('dialog', { name: 'Task templates' });
  await expect(list.getByText('4 tasks, 13.5 h')).toBeVisible();
  await list.getByRole('button', { name: 'Edit New screen' }).click();
  await page.getByRole('button', { name: 'Delete template' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(list.getByRole('button', { name: /^New screen/ })).toBeVisible();
});

test('adds the tasks to a story in the next sprint, without repeating one', async ({
  page,
}) => {
  const store = await open(page, [TEMPLATE]);
  await page.getByRole('button', { name: /^New screen/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Add tasks' });
  await sheet.getByRole('combobox', { name: /^User Story/ }).click();
  await page.getByRole('option', { name: /Search experience/ }).click();
  // The story has a "QA search" already.
  await expect(sheet.getByRole('checkbox', { name: /qa search/ })).not.toBeChecked();
  await expect(sheet.getByText('Already under this story')).toBeVisible();
  await expect(sheet.getByText('2 tasks, 6 h')).toBeVisible();
  await expect(
    sheet.getByText(/^You have \d+ h in Sprint Current, 6 h already/),
  ).toBeVisible();

  await sheet.getByRole('button', { name: FUTURE_SPRINT.name }).click();
  await expect(sheet.getByText(/^You have \d+ h in Sprint Future\.$/)).toBeVisible();
  await sheet.getByRole('button', { name: 'Add 2 tasks' }).click();
  await expect(page.getByText('Added 2 tasks, 6 h to “Search experience”')).toBeVisible();
  await expect(sheet).toBeHidden();

  expect(store[901]!.fields).toMatchObject({
    'System.Title': 'Build the screen',
    'System.IterationPath': FUTURE_SPRINT.path,
    'Microsoft.VSTS.Scheduling.RemainingWork': 6,
  });
  expect(store[901]!.relations[0]!.url).toMatch(/\/201$/);
  expect(store[902]!.fields['System.Title']).toBe('Code review');
  expect(store[903]).toBeUndefined();
});

test('tries again with only the tasks that failed', async ({ page }) => {
  const store = await open(page, [TEMPLATE]);
  let refuse = true;
  await page.route('**/_apis/wit/workitems/$Task**', (route) =>
    refuse && route.request().postData()?.includes('Code review')
      ? route.fulfill({ status: 400, json: { message: 'Activity cannot be empty.' } })
      : route.fallback(),
  );
  await page.getByRole('button', { name: 'Close' }).click();
  // From a story, the story is chosen already.
  await page.getByRole('button', { name: 'Add a task to Search experience' }).click();
  await page.getByRole('button', { name: 'Use a template' }).click();
  await page.getByRole('button', { name: /^New screen/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Add tasks' });
  await expect(sheet.getByRole('combobox', { name: /Search experience/ })).toBeVisible();
  await sheet.getByRole('button', { name: 'Add 2 tasks' }).click();

  await expect(sheet.getByText('Activity cannot be empty.')).toBeVisible();
  await expect(sheet.getByText('Added as #901')).toBeVisible();
  refuse = false;
  await sheet.getByRole('button', { name: 'Try again' }).click();
  await expect(sheet).toBeHidden();
  expect(store[902]!.fields).toMatchObject({
    'System.Title': 'Code review',
    'System.IterationPath': CURRENT_SPRINT.path,
  });
  expect(store[903]).toBeUndefined();
});

test('still works between sprints', async ({ page }) => {
  // Azure DevOps calls the last sprint current until the next one starts.
  await open(page, [TEMPLATE], async () => {
    await page.route('**/teamsettings/iterations?**', (route) =>
      route.fulfill({
        json: {
          value: [
            {
              ...CURRENT_SPRINT,
              attributes: {
                startDate: '2026-01-05T00:00:00Z',
                finishDate: '2026-01-16T00:00:00Z',
                timeFrame: 'current',
              },
            },
          ],
        },
      }),
    );
  });
  await page.getByRole('button', { name: /^New screen/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Add tasks' });
  await expect(sheet.getByText(/^Sprint Current has ended/)).toBeVisible();
  await sheet.getByRole('combobox', { name: /^User Story/ }).click();
  await page.getByRole('option', { name: /Authentication/ }).click();
  await expect(sheet.getByRole('button', { name: 'Add 3 tasks' })).toBeEnabled();
});
