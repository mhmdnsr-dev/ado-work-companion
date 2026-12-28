/** Makes docs/screenshots. Run with `npm run docs:screenshots`. */
import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from '../support/ado-mocks';
import { BURNDOWN, ITEMS, ME, NOW, PEOPLE, PROJECT, SPRINT } from './demo-data';

const OUT = 'docs/screenshots';

async function openDemo(page: Page, path: string) {
  await page.clock.setFixedTime(NOW);
  const store = await installAdoMocks(page);
  for (const id of Object.keys(store)) delete store[Number(id)];
  for (const item of ITEMS) store[item.id] = structuredClone(item);

  const list = (value: unknown[]) => ({ json: { count: value.length, value } });
  await page.route('**/_apis/work/teamsettings/iterations?**', (route) =>
    route.fulfill(list([SPRINT])),
  );
  await page.route('**/iterations/*/workitems**', (route) =>
    route.fulfill({
      json: {
        workItemRelations: ITEMS.filter(
          ({ fields }) => fields['System.IterationPath'] === SPRINT.path,
        ).map(({ id }) => ({ target: { id } })),
      },
    }),
  );
  await page.route('**/classificationnodes/iterations**', (route) =>
    route.fulfill({
      json: {
        id: 1,
        name: PROJECT,
        structureType: 'iteration',
        children: [{ id: 2, name: SPRINT.name, attributes: SPRINT.attributes }],
      },
    }),
  );
  await page.route('**/_apis/projects/*/teams?**', (route) =>
    route.fulfill(list([{ id: 'team', name: 'Shop Team', projectName: PROJECT }])),
  );
  await page.route('**/teams/*/members**', (route) =>
    route.fulfill(list(PEOPLE.map((identity) => ({ identity })))),
  );
  await page.route('**/api/analytics/**', (route) => route.fulfill(list(BURNDOWN)));
  await page.route('**/_apis/wit/wiql**', (route) => {
    const { query } = route.request().postDataJSON() as { query: string };
    const found = ITEMS.filter(({ fields, comments, history }) => {
      if (query.includes('@RecentMentions'))
        return comments?.some(({ text }) => text.includes(ME.id));
      if (query.includes('EVER')) return Boolean(history);
      if (query.includes("<> 'Closed'") && fields['System.State'] === 'Closed')
        return false;
      return !query.includes('@Me') || fields['System.AssignedTo'] === ME;
    });
    return route.fulfill({
      json: { queryType: 'flat', workItems: found.map(({ id }) => ({ id })) },
    });
  });

  if (path !== '/settings') await configureMockConnection(page, { project: PROJECT });
  await page.goto(path);
}

const press = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name }).filter({ visible: true }).first().click();

interface Shot {
  name: string;
  path: string;
  /** Text that means the screen is ready. */
  ready: string | RegExp;
  before?: (page: Page) => Promise<void>;
}

const PHONE: Shot[] = [
  {
    name: 'my-work',
    path: '/my-work',
    ready: 'Other sprints',
    before: async (page) => {
      await expect(page.getByRole('button', { name: /^4.5 of 8 hours/ })).toBeVisible();
    },
  },
  { name: 'task', path: '/my-work?item=2101', ready: 'Waiting for your reply' },
  {
    name: 'comments',
    path: '/my-work?item=2101&focus=comments',
    ready: /shop language or the phone/,
  },
  {
    name: 'timesheet',
    path: '/my-work?open=log-time',
    ready: /of 8 hours, 3.5 to go/,
    before: async (page) => {
      const more = page
        .getByRole('group', { name: /^Show the delivery estimate/ })
        .getByRole('button', { name: 'Half an hour more' });
      for (let i = 0; i < 3; i += 1) await more.click();
    },
  },
  { name: 'board', path: '/sprint', ready: 'Your sprint so far' },
  {
    name: 'move',
    path: '/sprint',
    ready: 'Your sprint so far',
    before: async (page) => {
      await press(page, /^Task 2101:/);
      await expect(page.getByRole('button', { name: 'Resolved' })).toBeVisible();
    },
  },
  {
    name: 'quick-add',
    path: '/sprint',
    ready: 'Your sprint so far',
    before: async (page) => {
      await press(page, /^Add a task to/);
      const sheet = page.getByRole('dialog', { name: 'Add tasks' });
      await sheet.getByLabel('Title').fill('Check it on a small phone');
      await sheet.getByLabel('Hours').fill('1');
      await sheet.getByRole('button', { name: 'Add task' }).click();
      await expect(sheet.getByText('Added 1')).toBeVisible();
      await sheet.getByLabel('Title').fill('Translate the labels');
      await sheet.getByLabel('Hours').fill('0.5');
    },
  },
  {
    name: 'days-off',
    path: '/sprint?view=progress',
    ready: 'Days off this sprint',
    before: async (page) => {
      // Thursday is off for the team in Azure DevOps, Friday for me.
      const thursday = { start: '2026-12-17T00:00:00Z', end: '2026-12-17T00:00:00Z' };
      await page.route('**/teamdaysoff?**', (route) =>
        route.fulfill({ json: { daysOff: [thursday] } }),
      );
      await page.goto('/sprint?view=progress&open=days-off');
      await page.getByRole('button', { name: 'Friday, December 18' }).click();
      await expect(page.getByText(/left for you in this sprint/)).toBeVisible();
    },
  },
  { name: 'inbox', path: '/inbox', ready: /shop language/ },
  { name: 'search', path: '/search', ready: 'Recent activity' },
  { name: 'setup', path: '/settings', ready: 'Connect so you can work on your tasks' },
];

const DESKTOP: Shot[] = [
  {
    name: 'desktop-progress',
    path: '/sprint?view=progress',
    ready: 'Burndown',
    before: async (page) => {
      await press(page, /^Everyone$/);
      await expect(page.getByRole('region', { name: 'Team sprint' })).toBeVisible();
    },
  },
  {
    name: 'desktop-board',
    path: '/sprint',
    ready: 'Your sprint so far',
    before: async (page) => {
      await press(page, /^Everyone$/);
      await expect(page.getByText('Sprint so far', { exact: true })).toBeVisible();
    },
  },
];

const VIEWS = [
  { shots: PHONE, viewport: { width: 390, height: 844 }, phone: true },
  { shots: DESKTOP, viewport: { width: 1440, height: 900 }, phone: false },
];

for (const theme of ['light', 'dark'] as const)
  for (const { shots, viewport, phone } of VIEWS)
    for (const { name, path, ready, before } of shots)
      test(`${name} ${theme}`, async ({ browser }) => {
        const context = await browser.newContext({
          viewport,
          colorScheme: theme,
          deviceScaleFactor: phone ? 2 : 1.5,
          hasTouch: phone,
          isMobile: phone,
          serviceWorkers: 'block',
          reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        await openDemo(page, path);
        await expect(page.getByText(ready).filter({ visible: true }).first()).toBeVisible(
          { timeout: 20_000 },
        );
        await before?.(page);
        await page.waitForLoadState('networkidle');
        await expect(page.locator('[data-slot=skeleton]:visible')).toHaveCount(0);
        await page.screenshot({
          path: `${OUT}/${name}-${theme}.png`,
          animations: 'disabled',
          caret: 'hide',
        });
        await context.close();
      });
