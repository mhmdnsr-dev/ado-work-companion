import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from 'next/font/google';
import type { ReactNode } from 'react';

import { APP_INFO, AUTHOR, STORAGE_KEYS } from '@core/constants';
import { AppProviders } from '@/components/providers';
import { JsonLd } from '@/components/seo/json-ld';
import { buildSiteGraph } from '@/lib/seo/schema';
import { SOCIAL_IMAGE } from '@/lib/seo/social-image';
import { getSiteUrl } from '@/lib/site-url';

import './globals.css';

/** Drawn for legibility: 0/O, 1/l/I and 8/B stay distinct in work item IDs. */
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ['latin'],
  variable: '--font-atkinson',
  // Next.js has no fallback metrics for this family yet.
  adjustFontFallback: false,
  display: 'swap',
});

const atkinsonMono = Atkinson_Hyperlegible_Mono({
  subsets: ['latin'],
  variable: '--font-atkinson-mono',
  adjustFontFallback: false,
  display: 'swap',
});

/** Runs before the page is drawn, for the `returning:` styles. */
const MARK_RETURNING = `try{if(localStorage.getItem('${STORAGE_KEYS.ORGANIZATION}'))document.documentElement.dataset.returning=''}catch{}`;

const siteUrl = getSiteUrl();
const description =
  'A daily companion for anyone with Azure DevOps tasks—update task status and remaining hours, add or read comments, and upload or view attachments.';

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: APP_INFO.name,
    template: `%s · ${APP_INFO.name}`,
  },
  description,
  applicationName: APP_INFO.name,
  authors: [{ name: AUTHOR.name, url: AUTHOR.portfolio }],
  creator: AUTHOR.name,
  publisher: AUTHOR.name,
  keywords: [
    'Azure DevOps',
    'work items',
    'ADO',
    'task management',
    'Story Points',
    APP_INFO.name,
  ],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: APP_INFO.shortName,
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/brand/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: APP_INFO.name,
    title: APP_INFO.name,
    description,
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: APP_INFO.name,
    description,
    images: [SOCIAL_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
  },
  formatDetection: {
    telephone: false,
  },
  alternates: {
    canonical: '/',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f1f2f5' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${atkinson.variable} ${atkinsonMono.variable}`}
    >
      <body className="min-h-dvh font-sans">
        <script dangerouslySetInnerHTML={{ __html: MARK_RETURNING }} />
        <JsonLd data={buildSiteGraph()} />
        <a
          href="#main-content"
          className="sr-only bg-primary text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-2 focus:ring-2 focus:ring-ring"
        >
          Skip to main content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
