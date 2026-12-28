import { expect, test, type Page } from '@playwright/test';

import { configureMockConnection, installAdoMocks } from './support/ado-mocks';

test.use({ viewport: { width: 360, height: 800 } });

/** What the browser blocked, from the first moment of every page. */
async function watch(page: Page) {
  const blocked: string[] = [];
  await page.exposeFunction('reportBlocked', (text: string) => blocked.push(text));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const report = (window as unknown as { reportBlocked: (text: string) => void })
        .reportBlocked;
      report(`${location.pathname}: ${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  return blocked;
}

const PAGES = ['/my-work', '/inbox', '/search', '/sprint', '/queries', '/settings'];

test('every page runs under the strict script rules', async ({ page }) => {
  const blocked = await watch(page);
  await installAdoMocks(page);
  await configureMockConnection(page);
  for (const path of PAGES) {
    await page.goto(path);
    // Shown by React, so the page's own scripts did run.
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible({
      timeout: 20_000,
    });
  }
  for (const path of ['/help', '/help/azure-devops-token', '/offline', '/no-such-page']) {
    await page.goto(path);
    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(
      1,
    );
  }
  await page.goto('/my-work?item=101');
  await expect(page.getByRole('button', { name: /^State:/ })).toBeVisible({
    timeout: 20_000,
  });
  expect(blocked).toEqual([]);
});

test('a script that is not ours does not run', async ({ page }) => {
  const blocked = await watch(page);
  await page.goto('/help');
  await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'window.hacked = 1';
    document.body.append(script);
    const box = document.createElement('div');
    box.innerHTML = '<img src="/nothing.png" onerror="window.hacked = 1">';
    document.body.append(box);
  });
  await expect.poll(() => blocked.length).toBe(2);
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
});
