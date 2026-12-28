import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { APP_INFO } from '@core/constants';
import { JsonLd } from '@/components/seo/json-ld';
import { AppFooter } from '@/components/shared/app-footer';
import { GUIDES, GuideView, guidePath } from '@/features/guides';
import { buildGuideSchema } from '@/lib/seo/schema';
import { SOCIAL_IMAGE } from '@/lib/seo/social-image';

interface Props {
  params: Promise<{ guide: string }>;
}

/** Made at build time. Any other address is not found. */
export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ guide: slug }));

async function findGuide({ params }: Props) {
  const { guide: slug } = await params;
  return GUIDES.find((guide) => guide.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, title, description, updated } = await findGuide(props);
  return {
    title,
    description,
    alternates: { canonical: guidePath(slug) },
    openGraph: {
      type: 'article',
      title: `${title} · ${APP_INFO.name}`,
      description,
      url: guidePath(slug),
      modifiedTime: updated,
      images: [SOCIAL_IMAGE],
    },
  };
}

export default async function GuidePage(props: Props) {
  const guide = await findGuide(props);
  return (
    <div className="flex min-h-dvh w-full flex-col bg-background">
      <JsonLd data={buildGuideSchema({ ...guide, path: guidePath(guide.slug) })} />
      <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 sm:px-6 md:py-10">
        <GuideView guide={guide} />
      </main>
      <AppFooter />
    </div>
  );
}
