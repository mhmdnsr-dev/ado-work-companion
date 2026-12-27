/**
 * Browser helpers for /api/config (PAT HttpOnly cookie only).
 * Org/project/apiVersion are stored in localStorage by the client.
 */

import { DEFAULT_PAT_COOKIE_LIFETIME, type PatCookieLifetime } from '@core/constants';
import { adoPatStatusSchema, type AdoPatStatus } from '@core/schemas';

async function parsePatStatus(response: Response): Promise<AdoPatStatus> {
  const json: unknown = await response.json().catch(() => null);
  const parsed = adoPatStatusSchema.safeParse(json);
  if (!response.ok) {
    const message =
      typeof json === 'object' &&
      json !== null &&
      'message' in json &&
      typeof (json as { message: unknown }).message === 'string'
        ? (json as { message: string }).message
        : `Config request failed (${response.status})`;
    throw new Error(message);
  }
  if (!parsed.success) {
    throw new Error('Unexpected config response from server.');
  }
  return parsed.data;
}

export async function fetchPatStatus(): Promise<AdoPatStatus> {
  const response = await fetch('/api/config', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    // The app waits for this before it shows anything.
    signal: AbortSignal.timeout(5_000),
  });
  return parsePatStatus(response);
}

/** Set or replace the HttpOnly PAT cookie. Pass empty string to keep existing. */
export async function savePatCookie(
  pat: string,
  cookieLifetime: PatCookieLifetime = DEFAULT_PAT_COOKIE_LIFETIME,
): Promise<AdoPatStatus> {
  const response = await fetch('/api/config', {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ pat, cookieLifetime }),
  });
  return parsePatStatus(response);
}

/**
 * Asks the dev server to sign in from `.env.local`. Resolves to null unless the
 * app runs under `npm run dev:local`.
 */
export async function signInFromLocalEnv(): Promise<{
  organization: string;
  project?: string;
} | null> {
  const response = await fetch('/api/dev/sign-in', {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
  });
  if (response.status === 404) return null;
  const json = (await response.json()) as {
    organization?: string;
    project?: string;
    message?: string;
  };
  if (!response.ok || !json.organization) {
    console.warn(json.message ?? 'Local sign-in failed.');
    return null;
  }
  return { organization: json.organization, project: json.project };
}

/** Clears the HttpOnly PAT cookie (Reset). */
export async function clearPatCookie(): Promise<AdoPatStatus> {
  const response = await fetch('/api/config', {
    method: 'DELETE',
    credentials: 'include',
    cache: 'no-store',
  });
  return parsePatStatus(response);
}
