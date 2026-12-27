import type { NextRequest } from 'next/server';

import { isAllowedAdoRequest } from '@/lib/server/ado-allowed';
import { createAzureProxy } from '@/lib/server/azure-proxy';
import { corsPreflightResponse } from '@/lib/server/cors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Client calls: `/api/ado/{organization}/_apis/...` (credentials: include)
 * Proxied to:   `https://dev.azure.com/{organization}/_apis/...`
 */
const proxy = createAzureProxy({
  host: 'dev.azure.com',
  name: 'Azure DevOps',
  allows: isAllowedAdoRequest,
});

export { proxy as GET, proxy as POST, proxy as PATCH, proxy as PUT, proxy as DELETE };

export async function OPTIONS(request: NextRequest) {
  return corsPreflightResponse(request);
}
