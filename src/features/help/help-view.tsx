import { createElement, type ReactNode } from 'react';
import { ExternalLink, House, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

import { APP_INFO, AUTHOR, NAV_ITEMS, type NavItemId } from '@core/constants';
import { BrandLockup } from '@/components/brand';
import { getNavIcon } from '@/components/layout/nav-icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GuideLinks } from '@/features/guides';
import { ContactForm } from '@/features/help/contact-form';

const PAT_PERMISSIONS = [
  'Work Items — Read & write',
  'Project and Team — Read',
  'Analytics — Read (optional, for sprint charts)',
  'Notifications — Read & write (optional, to follow items)',
] as const;

const STEPS = [
  'Create a Personal Access Token in Azure DevOps.',
  'Open Settings, enter your organization and token, and press Connect.',
  'Choose your project.',
] as const;

const SCREENS: Partial<Record<NavItemId, string>> = {
  'my-work': 'Your open tasks. Open one to change its state, log hours, or comment.',
  inbox: 'Work items that mention you, and the ones you follow.',
  search: 'Find any work item in the project, by title, ID, or filter.',
  sprint:
    'The sprint board, and its remaining work and burndown, for you or the whole team.',
  queries: 'Browse and run saved Azure DevOps queries for the selected project.',
};

/** One card of the page. */
function HelpSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      className="space-y-4 rounded-xl bg-card p-5 md:p-7"
      aria-labelledby={`${id}-heading`}
    >
      <h2 id={`${id}-heading`} className="scroll-mt-24 text-heading">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function HelpView() {
  return (
    <article className="mx-auto w-full max-w-3xl">
      <header className="space-y-4 pb-6 md:pb-10">
        <BrandLockup />
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-title">Help & About</h1>
          <Badge variant="secondary">v{APP_INFO.version}</Badge>
        </div>
        <p className="max-w-2xl text-muted-foreground">
          Connect Azure DevOps, find your work, and update it without living in classic
          boards.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="touch-target h-11 gap-2">
            <Link href="/">
              <House className="size-4" aria-hidden />
              Home
            </Link>
          </Button>
          <Button asChild className="touch-target h-11 gap-2">
            <Link href="/settings">
              <KeyRound className="size-4" aria-hidden />
              Open Settings
            </Link>
          </Button>
        </div>
      </header>

      <nav
        aria-label="Help sections"
        className="sticky top-0 z-20 -mx-4 flex scrollbar-none gap-2 overflow-x-auto bg-background/90 [mask-image:linear-gradient(to_right,black_88%,transparent)] px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur-md md:mx-0 md:flex-wrap md:[mask-image:none] md:px-0"
      >
        {[
          ['connect-heading', 'Connect'],
          ['guides-heading', 'Guides'],
          ['workflow-heading', 'Workflow'],
          ['install-heading', 'Install'],
          ['about-heading', 'About'],
          ['contact-heading', 'Contact'],
        ].map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="relative inline-flex h-9 shrink-0 items-center rounded-full bg-card px-4 text-label transition-colors before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] hover:bg-accent active:bg-muted"
          >
            {label}
          </a>
        ))}
      </nav>

      <div className="space-y-3 pt-2 md:space-y-5">
        <HelpSection id="connect" title="Connect Azure DevOps">
          <ol className="space-y-3">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-label text-action"
                >
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <div className="space-y-2 text-meta">
            <p className="font-semibold">Recommended token permissions</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {PAT_PERMISSIONS.map((permission) => (
                <li key={permission}>{permission}</li>
              ))}
            </ul>
          </div>
          <div className="flex gap-3 rounded-lg bg-muted p-4 text-meta">
            <ShieldCheck className="size-5 shrink-0 text-success" aria-hidden />
            <div>
              <p className="font-semibold">Keep your token private</p>
              <p className="mt-1">
                Treat it like a password. On a shared device, choose a short time to
                remember it, and press Reset in Settings when you finish.
              </p>
            </div>
          </div>
          <a
            href="https://learn.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 text-label underline-offset-4 hover:underline"
          >
            Microsoft PAT guide
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </HelpSection>

        <HelpSection id="guides" title="Guides">
          <GuideLinks />
        </HelpSection>

        <HelpSection id="workflow" title="Daily workflow">
          <dl className="space-y-4">
            {NAV_ITEMS.filter(({ id }) => SCREENS[id]).map(({ id, label, icon }) => (
              <div key={id} className="grid grid-cols-[auto_1fr] gap-x-3">
                <dt className="contents">
                  <span className="row-span-2 grid size-10 place-items-center rounded-md bg-accent text-action [--icon-cut:var(--accent)]">
                    {createElement(getNavIcon(icon), {
                      className: 'size-5',
                      'aria-hidden': true,
                    })}
                  </span>
                  <span className="text-item">{label}</span>
                </dt>
                <dd className="text-meta text-muted-foreground">{SCREENS[id]}</dd>
              </div>
            ))}
          </dl>
        </HelpSection>

        <HelpSection id="install" title="Install the app">
          <p className="text-meta text-muted-foreground">
            Supported browsers show an install action in Settings. On iPhone, open the
            site in Safari, use Share, then choose Add to Home Screen and Open as Web App.
          </p>
          <p className="text-meta text-muted-foreground">
            On Android, press and hold the app’s icon to go straight to Log time, New
            task, Sprint board, or My Work.
          </p>
        </HelpSection>

        <HelpSection id="about" title="About">
          <p className="text-meta text-muted-foreground">
            {APP_INFO.name} is built by {AUTHOR.name} for anyone managing daily work in
            Azure DevOps.
          </p>
          <nav
            aria-label="Author profiles"
            className="flex flex-wrap gap-x-4 gap-y-2 text-meta"
          >
            <a
              href={`mailto:${AUTHOR.email}`}
              className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline"
            >
              <Mail className="size-4" aria-hidden />
              Email
            </a>
            <a
              href={AUTHOR.portfolio}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline"
            >
              Portfolio
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
            <a
              href={AUTHOR.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline"
            >
              GitHub
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
            <a
              href={AUTHOR.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline"
            >
              LinkedIn
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </nav>
        </HelpSection>

        <HelpSection id="contact" title="Contact">
          <p className="text-meta text-muted-foreground">
            Send a question or report a problem. Replies go to your email.
          </p>
          <ContactForm />
        </HelpSection>
      </div>
    </article>
  );
}
