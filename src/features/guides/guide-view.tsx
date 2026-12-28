import type { ComponentType } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import Link from 'next/link';

import { APP_INFO } from '@core/constants';
import { BrandLockup } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { GUIDES, guidePath, type Guide, type GuideSlug } from '@/features/guides/guides';
import { HoursGuide } from '@/features/guides/hours-guide';
import { PhoneGuide } from '@/features/guides/phone-guide';
import { TokenGuide } from '@/features/guides/token-guide';

const BODY: Record<GuideSlug, ComponentType> = {
  'azure-devops-token': TokenGuide,
  'log-hours-azure-devops': HoursGuide,
  'azure-devops-on-phone': PhoneGuide,
};

const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

/** Links to the guides, on Help and under each guide. */
export function GuideLinks({ except }: { except?: GuideSlug }) {
  return (
    <ul className="divide-y">
      {GUIDES.filter(({ slug }) => slug !== except).map(({ slug, title }) => (
        <li key={slug}>
          <Link
            href={guidePath(slug)}
            className="flex min-h-control-lg items-center gap-3 py-2 text-item hover:text-action"
          >
            <span className="min-w-0 flex-1">{title}</span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function GuideView({ guide }: { guide: Guide }) {
  const Body = BODY[guide.slug];
  return (
    <div className="mx-auto w-full max-w-2xl">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-4">
        <Link
          href="/"
          aria-label={`${APP_INFO.name}, home`}
          className="min-h-control py-1"
        >
          <BrandLockup />
        </Link>
        <Link
          href="/help"
          className="inline-flex min-h-control items-center text-label text-action underline-offset-4 hover:underline"
        >
          All help
        </Link>
      </nav>

      <article className="mt-8 space-y-10">
        <header>
          <h1 className="text-title text-balance">{guide.title}</h1>
          <p className="mt-2 text-meta text-muted-foreground">
            Checked on{' '}
            <time dateTime={guide.updated}>{day.format(new Date(guide.updated))}</time>
          </p>
        </header>
        <Body />
      </article>

      <Button
        asChild
        size="lg"
        className="mt-10 h-auto min-h-control-lg w-full px-7 whitespace-normal sm:w-auto"
      >
        <Link href="/settings">
          Connect Azure DevOps
          <ArrowRight className="size-5" aria-hidden />
        </Link>
      </Button>

      <section aria-labelledby="more-guides" className="mt-12 rounded-xl bg-card p-panel">
        <h2 id="more-guides" className="text-heading">
          More guides
        </h2>
        <GuideLinks except={guide.slug} />
      </section>
      <p className="mt-6 text-meta text-muted-foreground">
        Azure DevOps is a Microsoft product. {APP_INFO.name} is independent and not made
        by Microsoft.
      </p>
    </div>
  );
}
