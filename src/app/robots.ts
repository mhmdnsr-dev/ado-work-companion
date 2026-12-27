import type { MetadataRoute } from 'next';

import { getSiteUrl } from '@/lib/site-url';

/**
 * Only the API is closed. Pages that must stay out of search results say
 * `noindex` themselves, and a search engine has to open them to read that:
 * closed here, their bare address could still be listed.
 */
export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl().origin;

  return {
    rules: [{ userAgent: '*', allow: '/', disallow: '/api/' }],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
