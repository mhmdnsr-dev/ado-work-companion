import type { NextRequest } from 'next/server';

import { jsonWithCors, resolveAllowedOrigin } from './cors';

function hostOf(origin: string): string | null {
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}

/**
 * True when another website's page made this request. Browsers say so
 * themselves, and older ones still name the page's origin. Apps and scripts
 * outside a browser send neither, and carry nobody's cookie.
 */
function isFromAnotherSite(request: NextRequest): boolean {
  // Named in CORS_ALLOWED_ORIGIN.
  if (resolveAllowedOrigin(request)) return false;
  const site = request.headers.get('sec-fetch-site');
  if (site) return site !== 'same-origin' && site !== 'none';
  const origin = request.headers.get('origin');
  return origin !== null && hostOf(origin) !== request.headers.get('host');
}

/** The refusal for a request another website made, or null to go on. */
export function refuseOtherSites(request: NextRequest) {
  return isFromAnotherSite(request)
    ? jsonWithCors(
        request,
        { message: 'This request came from another website.' },
        { status: 403 },
      )
    : null;
}

/**
 * The refusal for an address opened as a page or in a frame, or null to go on.
 * What Azure DevOps answers can be a file someone uploaded: the app reads it,
 * but it must never open as a page of ours.
 */
export function refuseOpeningAsPage(request: NextRequest) {
  return request.headers.get('sec-fetch-mode') === 'navigate'
    ? jsonWithCors(
        request,
        { message: 'Open this from the app, not as a page.' },
        { status: 403 },
      )
    : null;
}
