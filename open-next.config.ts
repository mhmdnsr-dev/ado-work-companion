import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// No incremental cache override: every page is static and nothing uses ISR.
export default defineCloudflareConfig();
