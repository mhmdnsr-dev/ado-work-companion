import type { Metadata } from 'next';

import { APP_INFO } from '@core/constants';
import { FirstScreen } from '@/components/layout/first-screen';
import { HomeGate } from '@/components/providers/home-gate';
import { SOCIAL_IMAGE } from '@/lib/seo/social-image';

export const metadata: Metadata = {
  title: { absolute: APP_INFO.name },
  description: APP_INFO.description,
  alternates: { canonical: '/' },
  openGraph: {
    title: APP_INFO.name,
    description: APP_INFO.description,
    url: '/',
    images: [SOCIAL_IMAGE],
  },
};

/**
 * Entry: configured users → My Work; otherwise → settings setup.
 * Org prefs live in localStorage; PAT lives in an HttpOnly cookie.
 */
export default function HomePage() {
  return <HomeGate fallback={<FirstScreen title="My Work" />} />;
}
