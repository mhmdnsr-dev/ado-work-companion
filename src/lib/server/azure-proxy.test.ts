import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DELETE as RESET, POST as SAVE } from '@/app/api/config/route';
import { isAllowedAdoRequest } from './ado-allowed';
import { createAzureProxy } from './azure-proxy';
import { applyPatCookie } from './pat-cookie';

const PAT = 'fake-token-for-tests';
const SITE = 'https://app.example';
const proxy = createAzureProxy({
  host: 'dev.azure.com',
  name: 'Azure DevOps',
  allows: isAllowedAdoRequest,
});
const upstream = vi.fn<typeof fetch>();

function call(path: string, headers: Record<string, string> = {}, signedIn = true) {
  const jar = new NextResponse();
  applyPatCookie(jar, PAT);
  const request = new NextRequest(`${SITE}/api/ado/${path}`, {
    headers: {
      host: 'app.example',
      ...(signedIn && { cookie: `ado_pat=${jar.cookies.get('ado_pat')!.value}` }),
      ...headers,
    },
  });
  const segments = path.split('?')[0]!.split('/').map(decodeURIComponent);
  return proxy(request, { params: Promise.resolve({ path: segments }) });
}

beforeEach(() => {
  vi.stubEnv('ADO_SESSION_SECRET', 'test-secret-that-is-at-least-32-characters');
  vi.stubGlobal('fetch', upstream);
  upstream.mockImplementation(async () => Response.json({ value: [] }));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  upstream.mockReset();
});

describe('the Azure DevOps proxy', () => {
  it('adds the token on the way out, and never returns it', async () => {
    const response = await call('contoso/My%20Shop/_apis/wit/workitems?ids=1,2', {
      'sec-fetch-site': 'same-origin',
      'sec-fetch-mode': 'cors',
    });
    expect(response.status).toBe(200);
    const [url, init] = upstream.mock.calls[0]!;
    expect(String(url)).toBe(
      'https://dev.azure.com/contoso/My%20Shop/_apis/wit/workitems?ids=1%2C2',
    );
    expect(new Headers(init!.headers).get('authorization')).toMatch(/^Basic /);
    expect(JSON.stringify([...response.headers]) + (await response.text())).not.toContain(
      PAT,
    );
  });

  it.each([
    ['another website', 'contoso/_apis/projects', { 'sec-fetch-site': 'cross-site' }],
    ['a neighbouring site', 'contoso/_apis/projects', { 'sec-fetch-site': 'same-site' }],
    [
      'an older browser elsewhere',
      'contoso/_apis/projects',
      { origin: 'https://evil.example' },
    ],
    [
      'a file opened as a page',
      'contoso/Shop/_apis/wit/attachments/abc?fileName=a.html',
      { 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'navigate' },
    ],
    ['a request the app never makes', 'contoso/_apis/git/repositories', {}],
  ])('refuses %s, before Azure DevOps hears of it', async (_name, path, headers) => {
    const response = await call(path, headers as Record<string, string>);
    expect(response.status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('asks for a token first', async () => {
    expect((await call('contoso/_apis/projects', {}, false)).status).toBe(401);
    expect(upstream).not.toHaveBeenCalled();
  });
});

describe('saving a token', () => {
  const send = (handler: typeof SAVE, headers: Record<string, string>) =>
    handler(
      new NextRequest(`${SITE}/api/config`, {
        method: 'POST',
        headers: { host: 'app.example', ...headers },
        body: JSON.stringify({ pat: PAT }),
      }),
    );

  it('works from our own page, and from an older browser', async () => {
    const ours: Record<string, string>[] = [
      { 'sec-fetch-site': 'same-origin' },
      { origin: SITE },
      {},
    ];
    for (const headers of ours) {
      const response = await send(SAVE, headers);
      expect(response.status).toBe(200);
      expect(response.headers.get('set-cookie')).toContain('ado_pat=');
    }
  });

  it('can not be done, or undone, by another website', async () => {
    const theirs: Record<string, string>[] = [
      { 'sec-fetch-site': 'cross-site' },
      { origin: 'https://evil.example' },
      { origin: 'null' },
    ];
    for (const handler of [SAVE, RESET])
      for (const headers of theirs) {
        const response = await send(handler, headers);
        expect(response.status).toBe(403);
        expect(response.headers.get('set-cookie')).toBeNull();
      }
  });

  it('works from a site named in CORS_ALLOWED_ORIGIN', async () => {
    vi.stubEnv('CORS_ALLOWED_ORIGIN', 'https://other.example');
    const headers = { origin: 'https://other.example', 'sec-fetch-site': 'cross-site' };
    expect((await send(SAVE, headers)).status).toBe(200);
  });
});
