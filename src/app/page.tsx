import type { Metadata } from 'next';

import { APP_INFO } from '@core/constants';
import { StartFrame } from '@/components/layout/start-frame';
import { HomeGate } from '@/components/providers/home-gate';
import { HomeView } from '@/features/home';
import { SOCIAL_IMAGE } from '@/lib/seo/social-image';

const title = `${APP_INFO.name}: your Azure DevOps tasks on your phone`;
const description =
  'Update Azure DevOps tasks, log hours, answer comments and follow your sprint from your phone. Free, with nothing to install.';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/', images: [SOCIAL_IMAGE] },
};

/** Both versions are in the HTML; the script in the root layout picks one. */
export default function HomePage() {
  return (
    <>
      <HomeGate />
      <div className="hidden returning:block">
        <StartFrame title="My Work" />
      </div>
      <div className="returning:hidden">
        <HomeView />
      </div>
    </>
  );
}
