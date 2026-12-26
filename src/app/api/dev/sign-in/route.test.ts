import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from './route';

const PAT = 'fake-token-for-tests';

function signIn(headers: Record<string, string> = {}) {
  return POST(
    new NextRequest('http://127.0.0.1:3000/api/dev/sign-in', {
      method: 'POST',
      headers: { host: '127.0.0.1:3000', ...headers },
    }),
  );
}

describe('local sign-in', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('ADO_DEV_SIGN_IN', '1');
    vi.stubEnv('ADO_SESSION_SECRET', 'test-secret-that-is-at-least-32-characters');
    vi.stubEnv('PAT_TOKEN', PAT);
    vi.stubEnv('ORGANIZATION', 'contoso');
    vi.stubEnv('PROJECT', 'Shop');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sets the encrypted cookie and never returns the token', async () => {
    const response = await signIn({ 'sec-fetch-site': 'same-origin' });
    expect(response.status).toBe(200);
    const cookie = response.headers.get('set-cookie') ?? '';
    expect(cookie).toMatch(/^ado_pat=.+HttpOnly/);
    const body = await response.text();
    expect(JSON.parse(body)).toEqual({ organization: 'contoso', project: 'Shop' });
    expect(body + cookie).not.toContain(PAT);
  });

  it.each([
    ['in production', { NODE_ENV: 'production' }, {}],
    ['without the flag', { ADO_DEV_SIGN_IN: '' }, {}],
    ['from another computer', {}, { host: '192.168.1.20:3000' }],
    ['through a foreign domain', {}, { host: 'evil.example' }],
    ['from another website', {}, { 'sec-fetch-site': 'cross-site' }],
  ])('does not exist %s', async (_name, env, headers) => {
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
    const response = await signIn(headers as Record<string, string>);
    expect(response.status).toBe(404);
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it.each([
    ['PAT_TOKEN', ''],
    ['ORGANIZATION', 'https://dev.azure.com/contoso'],
  ])('names %s when it is unusable', async (key, value) => {
    vi.stubEnv(key, value);
    const response = await signIn();
    expect(response.status).toBe(422);
    expect((await response.json()).message).toContain(key);
    expect(response.headers.get('set-cookie')).toBeNull();
  });
});
