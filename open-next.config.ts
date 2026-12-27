import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

/**
 * The live address, written into canonical links, the sitemap and link previews
 * at build time. Set here, so an old value in Cloudflare's build settings can't
 * send search engines to an address that is gone.
 */
const SITE_URL = 'https://ado-work-companion.mhmdnsr.workers.dev';

const config = {
  ...defineCloudflareConfig({
    // Every page is static and nothing uses ISR, so visitors get the pages made
    // at build time. Without this the Worker renders each one again per visit,
    // and the script rules from `lock-inline-scripts.mjs` are lost.
    incrementalCache: staticAssetsIncrementalCache,
    // Answers from those pages without starting Next.js first.
    enableCacheInterception: true,
  }),
  buildCommand: `NEXT_PUBLIC_SITE_URL=${SITE_URL} npm run build`,
};

export default config;
