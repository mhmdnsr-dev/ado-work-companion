import { defineCloudflareConfig } from '@opennextjs/cloudflare';

/**
 * The live address, written into canonical links, the sitemap and link previews
 * at build time. Set here, so an old value in Cloudflare's build settings can't
 * send search engines to an address that is gone.
 */
const SITE_URL = 'https://ado-work-companion.mhmdnsr.workers.dev';

const config = {
  // No incremental cache override: every page is static and nothing uses ISR.
  ...defineCloudflareConfig(),
  buildCommand: `NEXT_PUBLIC_SITE_URL=${SITE_URL} npm run build`,
};

export default config;
