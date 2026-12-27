import { expect, test, type Page } from '@playwright/test';

test.describe('configuration gate', () => {
  test('new visitors read what the app does, then connect', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Your Azure DevOps tasks, on your phone' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Connect Azure DevOps' }).first().click();
    await expect(page).toHaveURL(/\/settings$/, { timeout: 30_000 });
    await expect(
      page.getByRole('heading', { name: 'Connect so you can work on your tasks' }),
    ).toBeVisible();
    await expect(page.getByRole('textbox', { name: /^Organization$/i })).toBeVisible();
  });

  test('dashboard requires configuration and redirects', async ({ page }) => {
    await page.goto('/my-work');
    await expect(page).toHaveURL(/\/settings$/, { timeout: 30_000 });
    await expect(
      page.getByRole('heading', { name: 'Connect so you can work on your tasks' }),
    ).toBeVisible();
  });

  test('local sign-in does not exist in production', async ({ request }) => {
    const response = await request.post('/api/dev/sign-in');
    expect(response.status()).toBe(404);
    expect(response.headers()['set-cookie']).toBeUndefined();
  });

  test('removed configure route returns not found', async ({ request }) => {
    const response = await request.get('/configure', { maxRedirects: 0 });
    expect(response.status()).toBe(404);
  });

  test('offline shell is reachable without a PAT session', async ({ page }) => {
    await page.goto('/offline');
    await expect(
      page.getByRole('heading', { name: /You’re offline|You're offline/i }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Try again/i })).toBeVisible();
  });
});

test.describe('focused product routes', () => {
  test('serves Help & About publicly', async ({ page }) => {
    await page.goto('/help');
    await expect(page.getByRole('heading', { name: 'Help & About' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Daily workflow' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    await expect(page.getByRole('form', { name: 'Contact the author' })).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'About' }).getByRole('link', { name: 'GitHub' }),
    ).toBeVisible();
    // On the About card and in the footer.
    for (const area of [
      page.getByRole('region', { name: 'About' }),
      page.getByRole('navigation', { name: 'Author links' }),
    ])
      await expect(area.getByRole('link', { name: 'Portfolio' })).toHaveAttribute(
        'href',
        'https://me.mhmdnsr.workers.dev/en/',
      );
  });

  test('shows focused settings with advanced API version disclosure', async ({
    page,
  }) => {
    await page.goto('/help');
    await page.evaluate(() => {
      localStorage.setItem('ado.organization', 'contoso');
      localStorage.setItem('ado.apiVersion', '7.2-preview');
    });
    const response = await page.request.post('/api/config', {
      data: { pat: 'test-pat-for-settings', cookieLifetime: '14d' },
    });
    expect(response.ok()).toBe(true);

    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(
      page.locator('#main-content').getByText('Connection', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Projects', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Load Projects' })).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: 'API Version' })).toHaveCount(0);
    // No project yet, so the connection is already open.
    await page.getByRole('button', { name: /^More options/ }).click();
    await expect(page.getByRole('textbox', { name: 'API Version' })).toBeVisible();
  });

  test('keeps first-run setup focused until Continue', async ({ page }) => {
    await page.route('**/api/ado/**', async (route) => {
      await route.fulfill({ status: 200, json: { count: 0, value: [] } });
    });
    await page.goto('/settings');
    await page.getByRole('textbox', { name: /^Organization$/i }).fill('contoso');
    await page.getByPlaceholder('Personal Access Token').fill('test-first-run-pat');
    await page.getByRole('button', { name: 'Connect', exact: true }).click();

    await expect(
      page.getByRole('heading', { name: 'Choose your project' }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Continue to My Work' }).click();
    await expect(page).toHaveURL(/\/my-work$/);
  });

  test('setup keeps the project on screen, and says when a token is refused', async ({
    page,
  }) => {
    let refused = true;
    await page.route('**/api/ado/**', (route) =>
      refused
        ? route.fulfill({ status: 401, json: { message: 'Access denied.' } })
        : route.fulfill({
            json: {
              count: 2,
              value: [
                { id: '1', name: 'Alpha' },
                { id: '2', name: 'Beta' },
              ],
            },
          }),
    );
    await page.goto('/settings');
    await page.getByRole('textbox', { name: /^Organization$/i }).fill('contoso');
    await page.getByPlaceholder('Personal Access Token').fill('wrong-pat');
    await page.getByRole('button', { name: 'Connect', exact: true }).click();
    await expect(page.getByRole('alert').first()).toContainText('Could not connect');

    refused = false;
    await page.getByPlaceholder('Personal Access Token').fill('right-pat');
    await page.getByRole('button', { name: 'Try again' }).click();
    const project = page.locator('#project-combobox');
    await expect(project).toContainText('Alpha');
    await project.click();
    await page.getByRole('option', { name: 'Beta' }).click();
    await page.getByRole('button', { name: 'Continue to My Work' }).click();
    await expect(page).toHaveURL(/\/my-work$/);
    expect(await page.evaluate(() => localStorage.getItem('ado.project'))).toBe('Beta');
  });

  test('reset returns full Settings to focused setup', async ({ page }) => {
    await page.goto('/help');
    await page.evaluate(() => {
      localStorage.setItem('ado.organization', 'contoso');
      localStorage.setItem('ado.apiVersion', '7.2-preview');
    });
    const response = await page.request.post('/api/config', {
      data: { pat: 'test-reset-pat', cookieLifetime: '14d' },
    });
    expect(response.ok()).toBe(true);

    await page.goto('/settings');
    await expect(page.getByRole('complementary', { name: 'Primary' })).toBeVisible();
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(
      page.getByRole('heading', { name: 'Connect so you can work on your tasks' }),
    ).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Primary' })).toHaveCount(0);
  });
});

test.describe('native-like phone shell', () => {
  async function configurePhone(page: Page) {
    await page.goto('/help');
    await page.evaluate(() => {
      localStorage.setItem('ado.organization', 'contoso');
      localStorage.setItem('ado.project', 'Mobile Project');
      localStorage.setItem('ado.apiVersion', '7.2-preview');
    });
    const response = await page.request.post('/api/config', {
      data: { pat: 'test-pat-for-mobile-shell', cookieLifetime: '14d' },
    });
    expect(response.ok()).toBe(true);
  }

  for (const viewport of [
    { width: 320, height: 700 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
    { width: 740, height: 360 },
  ]) {
    test(`keeps phone navigation reachable at ${viewport.width}x${viewport.height}`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      await configurePhone(page);
      await page.goto('/my-work');

      const primary = page.getByRole('navigation', { name: 'Primary' });
      await expect(primary).toBeVisible();
      for (const name of ['My Work', 'Inbox', 'Search', 'Sprint']) {
        await expect(primary.getByRole('link', { name })).toBeVisible();
      }
      await expect(page.getByRole('button', { name: /^Open menu/ })).toBeVisible();

      const box = await primary.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);
      await context.close();
    });
  }

  test('provides the phone menu and search controls', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await configurePhone(page);
    await page.goto('/my-work');

    await page.getByRole('button', { name: /^Open menu/ }).click();
    const menu = page.getByRole('navigation', { name: 'Menu' });
    for (const name of ['Queries', 'Settings', 'Help & About']) {
      await expect(menu.getByRole('link', { name })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Close' }).click();

    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Search' })
      .click();
    await expect(page.getByRole('button', { name: 'New work item' })).toBeVisible();
    await page.getByRole('button', { name: 'Open filters' }).click();
    await expect(page.getByRole('heading', { name: 'Filters' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Show work items' })).toBeVisible();
    await page.getByRole('button', { name: 'Show work items' }).click();

    await page.goto('/search?item=not-a-number');
    await expect(page.getByText('Invalid work item link')).toBeVisible();
    await context.close();
  });
});

test.describe('PWA installation guidance', () => {
  test('shows Safari installation steps on iPhone', async ({ browser }) => {
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',
      viewport: { width: 390, height: 844 },
    });
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'platform', { value: 'iPhone' });
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 });
    });
    const page = await context.newPage();

    await page.goto('/settings');
    await expect(page.getByRole('region', { name: 'Install app' })).toBeVisible();
    await page.getByRole('button', { name: 'How to install' }).click();
    await expect(
      page.getByRole('heading', { name: /Install ADO Work on your iPhone/i }),
    ).toBeVisible();
    await expect(page.getByText('Add to Home Screen', { exact: false })).toBeVisible();

    await context.close();
  });

  test('guides iPhone Chrome users to Safari', async ({ browser }) => {
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/140.0 Mobile/15E148 Safari/604.1',
      viewport: { width: 390, height: 844 },
    });
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'platform', { value: 'iPhone' });
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 });
      let copyAttempts = 0;
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: () => {
            copyAttempts += 1;
            return copyAttempts === 1
              ? Promise.resolve()
              : Promise.reject(new Error('Clipboard unavailable'));
          },
        },
      });
    });
    const page = await context.newPage();

    await page.goto('/settings');
    await page.getByRole('button', { name: 'How to install' }).click();
    await expect(page.getByText('First, open this page in Safari')).toBeVisible();
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).first().click();
    await page.getByRole('button', { name: 'How to install' }).click();
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByRole('alert')).toContainText('could not be copied');

    await context.close();
  });

  test('uses the browser-native install prompt when available', async ({ page }) => {
    await page.goto('/settings');

    // Hydration attaches the beforeinstallprompt listener. Re-dispatch until it
    // catches the event instead of racing the provider's first effect.
    await expect
      .poll(
        async () => {
          await page.evaluate(() => {
            const event = new Event('beforeinstallprompt');
            Object.assign(event, {
              platforms: ['web'],
              prompt: () => Promise.resolve(),
              userChoice: Promise.resolve({ outcome: 'accepted' }),
            });
            window.dispatchEvent(event);
          });
          return page.getByRole('button', { name: 'Install', exact: true }).isVisible();
        },
        { message: 'waiting for the install prompt listener', timeout: 10_000 },
      )
      .toBe(true);

    await page.getByRole('button', { name: 'Install', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Install app' })).toHaveCount(0);
  });

  test('keeps a dismissed install banner hidden for the session', async ({ browser }) => {
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',
    });
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'platform', { value: 'iPhone' });
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 });
    });
    const page = await context.newPage();

    await page.goto('/settings');
    await page.getByRole('button', { name: 'Not now' }).click();
    await page.reload();
    await expect(page.getByRole('region', { name: 'Install app' })).toHaveCount(0);

    await context.close();
  });

  test('hides installation UI in standalone mode', async ({ page }) => {
    await page.addInitScript(() => {
      const originalMatchMedia = window.matchMedia.bind(window);
      window.matchMedia = (query: string) => {
        if (query === '(display-mode: standalone)') {
          return {
            matches: true,
            media: query,
            onchange: null,
            addListener: () => undefined,
            removeListener: () => undefined,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            dispatchEvent: () => true,
          };
        }
        return originalMatchMedia(query);
      };
    });

    await page.goto('/settings');
    await expect(page.getByRole('region', { name: 'Install app' })).toHaveCount(0);
  });
});
