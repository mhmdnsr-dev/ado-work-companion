import { NextResponse, type NextRequest } from 'next/server';

import { buildPatAuthorizationHeader } from '@core/utils';

import { applyCorsHeaders, jsonWithCors } from './cors';
import { readPatFromRequest } from './pat-cookie';
import { clientIpFromRequest, isAdoProxyLimited } from './rate-limit';
import { refuseOpeningAsPage, refuseOtherSites } from './request-guard';

const PASSED_BACK = [
  'content-type',
  'content-disposition',
  'x-vms-activityid',
  'x-vss-e2eid',
];

/**
 * A route handler that forwards allowed requests to one Azure DevOps host. The
 * PAT is decrypted from the HttpOnly `ado_pat` cookie, never from the browser's
 * request. `next.config.ts` adds the headers that stop an answer from running
 * as a page.
 */
export function createAzureProxy(options: {
  host: string;
  /** For the message when it can't be reached. */
  name: string;
  allows: (method: string, segments: readonly string[]) => boolean;
}) {
  return async function proxy(
    request: NextRequest,
    context: { params: Promise<{ path: string[] }> },
  ): Promise<Response> {
    const refused = refuseOtherSites(request) ?? refuseOpeningAsPage(request);
    if (refused) return refused;

    const { path } = await context.params;
    const method = request.method.toUpperCase();
    const pat = readPatFromRequest(request);
    if (isAdoProxyLimited(clientIpFromRequest(request), pat)) {
      return jsonWithCors(
        request,
        { message: 'Too many requests. Please try again shortly.' },
        { status: 429 },
      );
    }

    if (!options.allows(method, path)) {
      return jsonWithCors(
        request,
        { message: 'This app does not forward that Azure DevOps request.' },
        { status: 403 },
      );
    }

    if (!pat) {
      return jsonWithCors(
        request,
        {
          message: 'No access token found. Please save your connection settings first.',
          hasPat: false,
          configured: false,
        },
        { status: 401 },
      );
    }

    const target = new URL(
      `https://${options.host}/${path.map(encodeURIComponent).join('/')}`,
    );
    request.nextUrl.searchParams.forEach((value, key) => {
      target.searchParams.set(key, value);
    });

    const headers = new Headers({
      Accept: request.headers.get('accept') ?? 'application/json',
      Authorization: buildPatAuthorizationHeader(pat),
      'X-TFS-FedAuthRedirect': 'Suppress',
    });
    const contentType = request.headers.get('content-type');
    if (contentType) headers.set('Content-Type', contentType);

    let upstream: Response;
    try {
      upstream = await fetch(target, {
        method,
        headers,
        body: method === 'GET' ? undefined : await request.arrayBuffer(),
        cache: 'no-store',
        redirect: 'manual',
      });
    } catch (error) {
      return jsonWithCors(
        request,
        {
          message:
            error instanceof Error
              ? `Failed to reach ${options.name}: ${error.message}`
              : `Failed to reach ${options.name}`,
        },
        { status: 502 },
      );
    }

    const passed = new Headers({ 'cache-control': 'no-store' });
    for (const name of PASSED_BACK) {
      const value = upstream.headers.get(name);
      if (value) passed.set(name, value);
    }
    return applyCorsHeaders(
      request,
      new NextResponse(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: passed,
      }),
    );
  };
}
