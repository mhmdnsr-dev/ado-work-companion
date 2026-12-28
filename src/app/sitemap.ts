import type { MetadataRoute } from 'next';

import { GUIDES, guidePath } from '@/features/guides/guides';
import { getSiteUrl } from '@/lib/site-url';

/**
 * Sitemap following https://www.sitemaps.org/protocol.html
 * (loc, lastmod, changefreq, priority) via Next MetadataRoute.
 * Only a guide has a date: the build's own date would call every page new each time.
 * Image extensions (xmlns:image) included for the pictures on the home page.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl().origin;

  return [
    {
      url: `${site}/`,
      changeFrequency: 'weekly',
      priority: 1,
      images: ['my-work', 'timesheet', 'inbox', 'board'].map(
        (name) => `${site}/noprecache/home/${name}-light.webp`,
      ),
    },
    {
      url: `${site}/help`,
      changeFrequency: 'monthly',
      priority: 0.9,
      images: [`${site}/brand/logo-lockup.png`],
    },
    ...GUIDES.map(({ slug, updated }) => ({
      url: `${site}${guidePath(slug)}`,
      lastModified: updated,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
