import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { expect, test } from '@playwright/test';

test('another website can not replace the saved token', async ({ page, baseURL }) => {
  // Its page sends a form to our sign-in address as soon as it opens.
  const other = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html');
    response.end(`<form method="post" enctype="text/plain" action="${baseURL}/api/config">
      <input name='{"pat":"not-my-token","x":"' value='"}'></form>
      <script>document.forms[0].submit()</script>`);
  }).listen(0);
  const { port } = other.address() as AddressInfo;
  const answered = page.waitForResponse('**/api/config');
  await page.goto(`http://localhost:${port}/`);

  const response = await answered;
  expect(response.status()).toBe(403);
  expect(await response.headerValue('set-cookie')).toBeNull();
  other.close();
});

test('an answer from Azure DevOps never runs as a page', async ({ page, request }) => {
  const path = '/api/ado/contoso/Shop/_apis/wit/attachments/abc?fileName=a.html';
  expect((await page.goto(path))?.status()).toBe(403);

  const policy = (await request.get(path)).headers()['content-security-policy'];
  expect(policy).toBe("default-src 'none'; frame-ancestors 'none'; sandbox");
});

test('our own pages still reach the server', async ({ page }) => {
  await page.goto('/help');
  // Without a token the answer is "sign in first" (401), not a refusal (403).
  const answers = await page.evaluate(async () => {
    const path = '/api/ado/contoso/_apis/projects';
    const calls = [fetch(path), fetch(path.replace('projects', 'connectiondata'))];
    return Promise.all(calls.map(async (call) => (await call).status));
  });
  expect(answers).toEqual([401, 401]);

  const picture = page.waitForResponse('**/chartimages/burndown');
  await page.evaluate(() => {
    new Image().src =
      '/api/ado/contoso/Shop/Team/_apis/work/teamsettings/iterations/1/chartimages/burndown';
  });
  expect((await picture).status()).toBe(401);
});
