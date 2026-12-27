import { randomUUID } from 'node:crypto';

import type { NextConfig } from 'next';
import withPWAInit from '@ducanh2912/next-pwa';

import { LEGACY_ROUTES } from './src/core/constants/navigation';

/**
 * The PAT is forwarded from the browser to our own Route Handler proxy and must
 * never be cached, logged by an intermediary, or leaked through a referrer.
 *
 * CSP notes: Next.js, next-themes and Radix need 'unsafe-inline' for styles. For
 * scripts it is only the fallback here: `scripts/lock-inline-scripts.mjs` puts a
 * stricter rule in every page, with the hashes of that page's own scripts.
 * React needs 'unsafe-eval' in development only.
 *
 * Cloudflare serves static files without running Next.js, so `public/_headers`
 * repeats these headers. Keep the two in sync.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "connect-src 'self'",
].join('; ');

const baseSecurityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=()',
  },
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
];

const securityHeaders =
  process.env.NODE_ENV === 'production'
    ? [
        ...baseSecurityHeaders,
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]
    : baseSecurityHeaders;

/**
 * The app's own pages, kept with the scripts of the same build, so they open
 * without a connection. They hold no work data. `?shell` keeps them apart from
 * the live pages, which still come from the network first.
 * The service worker rule below repeats this list: it can't read this file.
 */
const OFFLINE_PAGES = [
  '/',
  '/my-work',
  '/inbox',
  '/sprint',
  '/search',
  '/queries',
  '/settings',
  '/help',
];
const buildRevision = randomUUID();

const withPWA = withPWAInit({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  // "/" is one of OFFLINE_PAGES.
  cacheStartUrl: false,
  dynamicStartUrl: false,
  // A reload when the connection returns would drop a comment being written.
  reloadOnOnline: false,
  // Cloudflare consumes `_headers` and returns 404 for it. One failed precache
  // request aborts the service worker install, so keep it out of the manifest.
  publicExcludes: ['!noprecache/**/*', '!_headers'],
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: false,
  fallbacks: {
    document: '/offline',
  },
  // Prepend NetworkOnly for /api so PAT-backed proxies are never Workbox-cached.
  // Matching cacheName "apis" replaces the default NetworkFirst /api/ rule.
  extendDefaultRuntimeCaching: true,
  workboxOptions: {
    manifestTransforms: [
      async (entries) => ({
        manifest: [
          ...entries,
          ...OFFLINE_PAGES.map((path) => ({
            url: `${path}?shell`,
            revision: buildRevision,
            size: 0,
          })),
        ],
        warnings: [],
      }),
    ],
    runtimeCaching: [
      {
        urlPattern: ({ request, sameOrigin, url: { pathname } }) =>
          sameOrigin &&
          request.mode === 'navigate' &&
          /^\/(my-work|inbox|sprint|search|queries|settings|help)?$/.test(pathname),
        // Nothing is ever put in this cache: when the network fails or is slow,
        // the page comes from this build's own files.
        handler: 'NetworkFirst',
        options: {
          cacheName: 'app-pages',
          networkTimeoutSeconds: 4,
          plugins: [
            {
              cacheWillUpdate: async () => null,
              cachedResponseWillBeUsed: async ({ request }) => {
                const name = (await caches.keys()).find((key) =>
                  key.includes('precache'),
                );
                if (!name) return undefined;
                const cache = await caches.open(name);
                return cache.match(new URL(request.url).pathname, {
                  ignoreSearch: true,
                  ignoreVary: true,
                });
              },
            },
          ],
        },
      },
      {
        urlPattern: ({ sameOrigin, url: { pathname } }) =>
          Boolean(sameOrigin && pathname.startsWith('/api/')),
        handler: 'NetworkOnly',
        method: 'GET',
        options: {
          cacheName: 'apis',
        },
      },
      {
        urlPattern: ({ sameOrigin, url: { pathname } }) =>
          Boolean(sameOrigin && pathname.startsWith('/api/')),
        handler: 'NetworkOnly',
        method: 'POST',
        options: {
          cacheName: 'apis-mutating',
        },
      },
    ],
  },
});

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  /** Query strings carry over, so shared `?item=` links keep working. */
  async redirects() {
    return LEGACY_ROUTES.map((route) => ({ ...route, permanent: false }));
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        // Allows the service worker to control the whole origin.
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Service-Worker-Allowed', value: '/' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          ...securityHeaders,
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
          // Data for the app, never a page: a file from Azure DevOps can't run here.
          {
            key: 'Content-Security-Policy',
            value: "default-src 'none'; frame-ancestors 'none'; sandbox",
          },
        ],
      },
    ];
  },
};

export default withPWA(nextConfig);
