import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { APP_INFO } from '@core/constants';
import { BrandMark } from '@/components/brand';
import { AppFooter } from '@/components/shared/app-footer';
import { Button } from '@/components/ui/button';
import { guidePath, type GuideSlug } from '@/features/guides/guides';
import { Screenshot, type ScreenshotName } from '@/features/home/screenshot';
import { cn } from '@/lib/utils';

const JOBS: { title: string; text: string; image: ScreenshotName; alt: string }[] = [
  {
    title: 'Log your hours before you forget them',
    text: 'See how much of today is logged, and add the rest to several tasks at once. Every save can be undone.',
    image: 'timesheet',
    alt: 'Today: 4.5 of 8 hours logged, with buttons to add hours to several tasks',
  },
  {
    title: 'Answer people without looking for the task',
    text: 'Comments that mention you, with those still waiting for your reply on top. Reply right there.',
    image: 'inbox',
    alt: 'Inbox with comments that mention you, each with a Reply button',
  },
  {
    title: 'See the whole sprint on one screen',
    text: 'Each User Story with its tasks, and how far each one is. Tap a task to move it or log time.',
    image: 'board',
    alt: 'Sprint board on a phone: a folder for each User Story, and a bar on each task showing its state',
  },
];

const STEPS: { title: string; text: string; guide?: GuideSlug }[] = [
  {
    title: 'Create a token in Azure DevOps',
    text: 'It needs two permissions: Work Items (Read & write) and Project and Team (Read).',
    guide: 'azure-devops-token',
  },
  {
    title: 'Paste it here with your organization',
    text: 'The name after dev.azure.com/ in your address bar.',
  },
  { title: 'Choose your project', text: 'My Work opens with the tasks assigned to you.' },
];

const WIDTH = 'mx-auto w-full max-w-5xl px-5 md:px-8';

function ConnectButton({ className }: { className?: string }) {
  return (
    <Button
      size="lg"
      asChild
      className={cn(
        'h-auto min-h-control-lg max-w-full shrink px-7 whitespace-normal',
        className,
      )}
    >
      <Link href="/settings">
        Connect Azure DevOps
        <ArrowRight className="size-5" aria-hidden />
      </Link>
    </Button>
  );
}

/** `/` for someone who hasn't set up the app. Everyone else goes to My Work. */
export function HomeView() {
  return (
    <div className="bg-background">
      <main id="main-content" tabIndex={-1}>
        <section className="safe-top overflow-hidden bg-primary text-primary-foreground">
          <div
            className={cn(WIDTH, 'grid grid-cols-1 gap-x-12 md:grid-cols-[1.2fr_1fr]')}
          >
            <div className="pt-6 pb-10 md:py-20">
              <p className="flex items-center gap-2.5 text-label">
                <BrandMark size={36} />
                {APP_INFO.name}
              </p>
              <h1 className="mt-8 text-display text-balance md:mt-14">
                Your Azure DevOps tasks, on your phone
              </h1>
              <p className="mt-4 max-w-prose text-body text-pretty">
                Update a task, log your hours and answer comments in a few taps, without
                the full Boards site. Free, and there is nothing to install.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
                <ConnectButton className="bg-on-fill text-primary hover:bg-on-fill/90 focus-visible:ring-on-fill" />
                <Link
                  href="/help"
                  className="inline-flex min-h-control items-center text-label underline underline-offset-4 focus-visible:ring-on-fill focus-visible:ring-offset-primary"
                >
                  How it works
                </Link>
              </div>
            </div>
            <Screenshot
              name="my-work"
              first
              alt="My Work: a coloured folder for each User Story, with the current task and its hours first"
              className="h-96 md:mt-16 md:h-auto md:max-h-136 md:self-end"
            />
          </div>
        </section>

        <div className={cn(WIDTH, 'space-y-16 py-16 md:space-y-24 md:py-24')}>
          {JOBS.map((job, index) => (
            <section
              key={job.image}
              className="grid grid-cols-1 items-center gap-x-16 gap-y-7 md:grid-cols-2"
            >
              <div className={cn(index % 2 === 1 && 'md:order-last')}>
                <h2 className="text-title text-balance">{job.title}</h2>
                <p className="mt-3 max-w-prose text-body text-pretty text-muted-foreground">
                  {job.text}
                </p>
              </div>
              <Screenshot
                name={job.image}
                alt={job.alt}
                className="h-96 border-b border-b-border"
              />
            </section>
          ))}
        </div>

        <section className="bg-sidebar text-on-fill">
          <div
            className={cn(
              WIDTH,
              'grid grid-cols-1 gap-x-16 gap-y-12 py-16 md:grid-cols-2',
            )}
          >
            <div>
              <h2 className="text-title text-balance">Your token stays with you</h2>
              <p className="mt-3 max-w-prose text-body text-pretty">
                It is encrypted in a cookie on your own device, where scripts can’t read
                it. Each request passes through this app’s server to Azure DevOps, and the
                server keeps no copy. Reset in Settings removes it.
              </p>
            </div>
            <div>
              <h2 className="text-title text-balance">Start in three steps</h2>
              <ol className="mt-5 space-y-5">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span
                      aria-hidden
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-label text-primary-foreground"
                    >
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-item">{step.title}</h3>
                      <p className="text-body">{step.text}</p>
                      {step.guide ? (
                        <Link
                          href={guidePath(step.guide)}
                          className="inline-flex min-h-control items-center text-label underline underline-offset-4 focus-visible:ring-on-fill focus-visible:ring-offset-sidebar"
                        >
                          Show me how
                        </Link>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
              <ConnectButton className="mt-8 w-full sm:w-auto" />
            </div>
          </div>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
