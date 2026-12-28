import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 360, height: 800 } });

const GUIDES = [
  ['/help/azure-devops-token', 'How to create an Azure DevOps token'],
  ['/help/log-hours-azure-devops', 'How to log hours in Azure DevOps'],
  ['/help/azure-devops-on-phone', 'How to use Azure DevOps on your phone'],
] as const;

for (const [path, title] of GUIDES)
  test(`search engines can read ${path}`, async ({ request, page }) => {
    // From the server's answer alone, before any script runs.
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain(`<title>${title} · ADO Work Companion</title>`);
    expect(html).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`));
    expect(html).not.toContain('noindex');

    await page.goto(path);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      new RegExp(`${path}$`),
    );
    const description = await page
      .locator('meta[name=description]')
      .getAttribute('content');
    expect(description!.length).toBeGreaterThan(70);
    expect(description!.length).toBeLessThanOrEqual(170);
    const data = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) => scripts.map((script) => script.textContent));
    expect(data.join()).toContain('TechArticle');
    expect(data.join()).toContain('BreadcrumbList');

    expect(await (await request.get('/sitemap.xml')).text()).toContain(`${path}</loc>`);
    expect(await (await request.get('/llms.txt')).text()).toContain(`${path})`);
  });

test('a guide that does not exist is not found', async ({ request }) => {
  expect((await request.get('/help/no-such-guide')).status()).toBe(404);
});

test('leads from Help to a guide, to the next one, and to the setup', async ({
  page,
}) => {
  await page.goto('/help');
  await page.getByRole('link', { name: GUIDES[1][1] }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(GUIDES[1][1]);
  await page.getByRole('link', { name: GUIDES[0][1] }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(GUIDES[0][1]);
  await page.getByRole('link', { name: 'Connect Azure DevOps' }).click();
  await expect(page.getByRole('textbox', { name: 'Organization' })).toBeVisible();
  // In a new tab, so what is typed here stays.
  const [guide] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('link', { name: 'How to get a token' }).click(),
  ]);
  await expect(guide.getByRole('heading', { level: 1 })).toHaveText(GUIDES[0][1]);
});
