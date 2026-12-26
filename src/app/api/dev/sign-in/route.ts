import { NextResponse, type NextRequest } from 'next/server';

import {
  DEFAULT_PAT_COOKIE_LIFETIME,
  patCookieMaxAgeSeconds,
} from '@core/constants/pat-cookie';
import { adoConnectionSchema } from '@core/schemas';
import { applyPatCookie } from '@/lib/server/pat-cookie';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LOOPBACK_HOST = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

/**
 * True only under `npm run dev:local`, for a request this app made on this
 * computer. The host check also stops a website that points its own domain at
 * 127.0.0.1.
 */
function isAllowed(request: NextRequest): boolean {
  if (process.env.NODE_ENV !== 'development') return false;
  if (process.env.ADO_DEV_SIGN_IN !== '1') return false;
  const site = request.headers.get('sec-fetch-site');
  return (
    LOOPBACK_HOST.test(request.headers.get('host') ?? '') &&
    (site === null || site === 'same-origin')
  );
}

/**
 * Signs a local browser in from PAT_TOKEN, ORGANIZATION and PROJECT in
 * `.env.local`. The token goes straight into the usual encrypted HttpOnly
 * cookie; it is never logged or returned.
 */
export async function POST(request: NextRequest) {
  if (!isAllowed(request)) {
    return NextResponse.json({ message: 'Not found' }, { status: 404 });
  }

  const pat = process.env.PAT_TOKEN?.trim() ?? '';
  const organization = process.env.ORGANIZATION?.trim() ?? '';
  const project = process.env.PROJECT?.trim() || undefined;

  const problem = !pat
    ? 'PAT_TOKEN is empty.'
    : !adoConnectionSchema.shape.organization.safeParse(organization).success
      ? 'ORGANIZATION must be the organization name only, not a URL.'
      : null;
  if (problem) {
    return NextResponse.json(
      { message: `Local sign-in skipped. ${problem} Check .env.local.` },
      { status: 422 },
    );
  }

  const response = NextResponse.json({ organization, project });
  applyPatCookie(response, pat, patCookieMaxAgeSeconds(DEFAULT_PAT_COOKIE_LIFETIME));
  return response;
}
