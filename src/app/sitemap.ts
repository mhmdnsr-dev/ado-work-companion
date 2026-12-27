import type { MetadataRoute } from 'next';

import { getSiteUrl } from '@/lib/site-url';

/**
 * Sitemap following https://www.sitemaps.org/protocol.html
 * (loc, lastmod, changefreq, priority) via Next MetadataRoute.
 * Image extensions (xmlns:image) included for the pictures on the home page.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl().origin;
  const lastModified = new Date();

  return [
    {
      url: `${site}/`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
      images: ['my-work', 'timesheet', 'inbox', 'board'].map(
        (name) => `${site}/noprecache/home/${name}-light.webp`,
      ),
    },
    {
      url: `${site}/help`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.9,
      images: [`${site}/brand/logo-lockup.png`],
    },
  ];
}
