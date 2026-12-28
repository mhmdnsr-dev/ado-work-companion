import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

type Store = Awaited<ReturnType<typeof installAdoMocks>>;
const BLAIR = { id: 'user-2', displayName: 'Blair Smith' };

test.describe('task screen', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  async function open(page: Page, id: number, change?: (store: Store) => void) {
    const store = await installAdoMocks(page);
    change?.(store);
    await configureMockConnection(page);
    await page.goto(`/search?item=${id}`);
    const sheet = page.getByRole('dialog').first();
    await expect(sheet.getByRole('button', { name: /^State:/ })).toBeVisible({
      timeout: 20_000,
    });
    return { store, sheet };
  }

  test('comments on the task or its User Story, and undoes it', async ({ page }) => {
    const { store, sheet } = await open(page, 101, (items) => {
      items[201]!.comments = [
        { id: 1, text: 'Design is final', createdBy: BLAIR, createdDate: '2026-01-05' },
      ];
    });
    await sheet.getByLabel('Comment on this task').fill('if a < b\nthen stop');
    await sheet.getByRole('button', { name: 'Send comment' }).click();
    await expect(page.getByText('Commented on this task')).toBeVisible();
    expect(store[101]!.comments!.map((comment) => comment.text)).toEqual([
      'if a &lt; b<br/>then stop',
    ]);
    await expect(sheet.getByText('if a < b')).toBeVisible();

    await sheet.getByLabel('Comment on this task').click();
    await sheet.getByRole('button', { name: 'User Story', exact: true }).click();
    await expect(sheet.getByText('Design is final')).toBeVisible();
    await sheet.getByLabel('Comment on the User Story').fill('Agreed');
    await sheet.getByRole('button', { name: 'Send comment' }).click();
    await expect(page.getByText('Commented on the User Story')).toBeVisible();
    expect(store[201]!.comments).toHaveLength(2);
    expect(store[101]!.comments).toHaveLength(1);

    await page
      .getByRole('listitem')
      .filter({ hasText: 'Commented on the User Story' })
      .getByRole('button', { name: 'Undo' })
      .click();
    await expect(page.getByText('Comment removed')).toBeVisible();
    expect(store[201]!.comments!.map((comment) => comment.text)).toEqual([
      'Design is final',
    ]);
  });

  test('shows hours done, and who waits for my reply until I answer', async ({
    page,
  }) => {
    const { sheet } = await open(page, 101, (items) => {
      items[101]!.fields['Microsoft.VSTS.Scheduling.CompletedWork'] = 4;
      items[101]!.comments = [
        {
          id: 1,
          text: '<a href="#" data-vss-mention="version:2.0,user-1">@Alex Doe</a> which date?',
          createdBy: BLAIR,
          createdDate: '2026-01-05',
        },
      ];
    });
    const fill = sheet.locator('[data-slot=hours-meter] > div');
    await expect(fill).toHaveAttribute('style', /width: 50%/);
    await expect(sheet.getByText('Waiting for your reply')).toBeVisible();

    await sheet.getByLabel('Comment on this task').fill('The first one');
    await sheet.getByRole('button', { name: 'Send comment' }).click();
    await expect(sheet.getByText('Waiting for your reply')).toBeHidden();
  });

  test('shows the comments without scrolling, under a task with a short description', async ({
    page,
  }) => {
    const { sheet } = await open(page, 101, (items) => {
      items[101]!.fields['System.Title'] =
        'Show the delivery estimate on the checkout page for guests';
      items[101]!.fields['System.Description'] =
        '<p>Show the earliest and latest date under each delivery option.</p>';
      items[101]!.fields['Microsoft.VSTS.Scheduling.CompletedWork'] = 4;
    });
    const dock = (await sheet.getByLabel('Comment on this task').boundingBox())!;
    const heading = sheet.getByRole('heading', { name: 'Comments' });
    await expect(async () => {
      const box = (await heading.boundingBox())!;
      expect(box.y + box.height).toBeLessThan(dock.y);
    }).toPass();
  });

  for (const height of [800, 480])
    test(`dragging sets the hours, scrolling past does not (${height}px tall)`, async ({
      browser,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'Real touches need Chromium');
      const context = await browser.newContext({
        viewport: { width: 360, height },
        hasTouch: true,
        isMobile: true,
        serviceWorkers: 'block',
      });
      const page = await context.newPage();
      const { sheet } = await open(page, 101);
      const slider = sheet.getByRole('slider', { name: 'Choose hours' });
      const touches = await context.newCDPSession(page);
      /** From one number of hours to another, or up the page from the first. */
      async function swipe(from: number, to: number, up = 0) {
        const box = (await slider.boundingBox())!;
        const at = (hours: number) =>
          box.x + 14 + ((box.width - 28) * (hours - 0.5)) / 7.5;
        const y = box.y + box.height / 2;
        const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', part = 0) =>
          touches.send('Input.dispatchTouchEvent', {
            type,
            touchPoints:
              type === 'touchEnd'
                ? []
                : [{ x: at(from) + (at(to) - at(from)) * part, y: y - up * part }],
          });
        await send('touchStart');
        for (let part = 0.1; part <= 1.01; part += 0.1) await send('touchMove', part);
        await send('touchEnd');
      }

      // The sheet slides in first.
      await expect(async () => {
        await swipe(1, 3.5);
        await expect(slider).toHaveValue('3.5', { timeout: 500 });
      }).toPass();
      await swipe(6, 6, 100);
      await expect(sheet.getByLabel('Hours to log')).toHaveValue('3.5');
      await expect(slider).toHaveValue('3.5');
      await context.close();
    });

  test('mentions a person from the list', async ({ page }) => {
    const { store, sheet } = await open(page, 101);
    const box = sheet.getByLabel('Comment on this task');
    await box.pressSequentially('Hi @bla');
    await sheet.getByRole('button', { name: /^Blair Smith/ }).click();
    await expect(box).toHaveValue('Hi @Blair Smith ');
    await box.pressSequentially('please check');
    await sheet.getByRole('button', { name: 'Send comment' }).click();
    await expect(page.getByText('Commented on this task')).toBeVisible();
    expect(store[101]!.comments![0]!.text).toBe(
      'Hi <a href="#" data-vss-mention="version:2.0,user-2">@Blair Smith</a> please check',
    );
  });

  test('typed text survives a quick update and closing the task', async ({ page }) => {
    const { sheet } = await open(page, 101);
    await sheet.getByLabel('Comment on this task').fill('Half a thought');
    await sheet.getByRole('button', { name: 'Log 1 hour' }).click();
    await expect(page.getByText('Logged 1h on #101 · 3h remaining')).toBeVisible();
    await expect(sheet.getByLabel('Comment on this task')).toHaveValue('Half a thought');

    await sheet.getByRole('button', { name: 'Close work item' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('button', { name: /^Open Task 101/ }).click();
    await expect(page.getByLabel('Comment on this task')).toHaveValue('Half a thought');
  });

  test('keeps edited details through a state change, and asks before losing them', async ({
    page,
  }) => {
    const { store, sheet } = await open(page, 101);
    await sheet.getByRole('button', { name: /^Details/ }).click();
    await sheet.getByLabel('Tags').fill('urgent');
    await sheet.getByRole('button', { name: /^State: Active/ }).click();
    await page
      .getByRole('dialog', { name: 'Move to' })
      .getByRole('button', { name: 'Resolved' })
      .click();
    await expect(page.getByText('#101 moved to Resolved')).toBeVisible();
    await expect(sheet.getByLabel('Tags')).toHaveValue('urgent');

    await page.keyboard.press('Escape');
    const confirm = page.getByRole('dialog', { name: 'Discard your changes?' });
    await confirm.getByRole('button', { name: 'Keep editing' }).click();
    await sheet.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Saved #101')).toBeVisible();
    expect(store[101]!.fields['System.Tags']).toBe('urgent');
    expect(store[101]!.fields['System.State']).toBe('Resolved');
    // The comment box is back once nothing is unsaved.
    await expect(sheet.getByLabel('Comment on this task')).toBeVisible();
  });

  test('shows formatting but never runs what is inside it', async ({ page }) => {
    const { sheet } = await open(page, 101, (items) => {
      items[101]!.fields['System.Description'] =
        '<h2>Steps</h2><ul><li>Open <b>cart</b></li></ul>' +
        '<img src="x" onerror="window.hacked=1"><script>window.hacked=1</script>' +
        '<a href="javascript:window.hacked=1">bad link</a>' +
        '<a href="https://example.com/spec">good link</a>' +
        '<p style="position:fixed;inset:0" onclick="window.hacked=1">styled</p>';
    });
    const text = sheet.getByRole('region', { name: 'Description' });
    await expect(text.getByRole('listitem')).toHaveText('Open cart');
    await expect(text.locator('strong')).toHaveText('cart');
    await expect(text.getByRole('link', { name: 'good link' })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    );
    await expect(text.getByRole('link', { name: 'bad link' })).toHaveCount(0);
    await expect(text.locator('img, script, [style], [onclick]')).toHaveCount(0);
    expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
  });

  test('a story lists its tasks and opens them', async ({ page }) => {
    const { sheet } = await open(page, 201);
    // No parent and no hours here, so no switch and no log panel.
    await expect(sheet.getByRole('group', { name: 'Comment on' })).toHaveCount(0);
    const children = sheet.getByRole('region', { name: 'Child items' });
    await expect(children.getByText(/can’t be opened with your access/)).toBeVisible();
    await children.getByRole('button', { name: /QA search/ }).click();
    await expect(page).toHaveURL(/item=301$/);
    await expect(page.getByRole('dialog', { name: 'QA search' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog', { name: 'Search experience' })).toBeVisible();
  });

  test('removes the right attachment even if the list moved', async ({ page }) => {
    const file = (name: string) => ({
      rel: 'AttachedFile',
      url: `https://dev.azure.com/contoso/_apis/wit/attachments/${name}`,
      attributes: { name },
    });
    const { store, sheet } = await open(page, 101, (items) => {
      items[101]!.relations = [file('mine.png')];
    });
    await sheet.getByRole('button', { name: /^Attachments/ }).click();
    // Someone adds a file first, so position 0 is now theirs.
    store[101]!.relations.unshift(file('theirs.png'));
    store[101]!.rev += 1;
    const remove = async () => {
      await sheet
        .getByRole('listitem')
        .filter({ hasText: 'mine.png' })
        .getByRole('button', { name: 'Remove' })
        .click();
      await page
        .getByRole('dialog', { name: 'Remove this attachment?' })
        .getByRole('button', { name: 'Remove' })
        .click();
    };
    await remove();
    await expect(page.getByText(/Someone else changed this work item/)).toBeVisible();
    expect(store[101]!.relations).toHaveLength(2);
    await expect(sheet.getByText('theirs.png')).toBeVisible();
    await remove();
    await expect(page.getByText('Attachment removed')).toBeVisible();
    expect(store[101]!.relations.map((link) => link.attributes?.name)).toEqual([
      'theirs.png',
    ]);
  });
});
