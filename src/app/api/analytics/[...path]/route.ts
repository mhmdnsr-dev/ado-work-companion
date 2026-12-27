import type { NextRequest } from 'next/server';

import { isAllowedAnalyticsRequest } from '@/lib/server/ado-allowed';
import { createAzureProxy } from '@/lib/server/azure-proxy';
import { corsPreflightResponse } from '@/lib/server/cors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Client calls: `/api/analytics/{organization}/{project}/_odata/...`
 * Proxied to:   `https://analytics.dev.azure.com/{organization}/{project}/_odata/...`
 *
 * Requires PAT scope: Analytics (read).
 */
export const GET = createAzureProxy({
  host: 'analytics.dev.azure.com',
  name: 'Azure DevOps Analytics',
  allows: isAllowedAnalyticsRequest,
});

export async function OPTIONS(request: NextRequest) {
  return corsPreflightResponse(request);
}
