import Link from 'next/link';
import type { ReactNode } from 'react';

import { BrandMark } from '@/components/brand';
import { AppFooter } from '@/components/shared/app-footer';
import { Skeleton } from '@/components/ui/skeleton';

/** The page around the setup steps. */
export function SetupPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full flex-col bg-background">
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 flex-col items-center justify-center px-4 py-10"
      >
        <div className="w-full max-w-2xl">{children}</div>
      </main>
      <AppFooter className="border-t border-border px-4 py-5 text-center text-meta text-muted-foreground" />
    </div>
  );
}

export function ConnectStep({ children }: { children: ReactNode }) {
  return (
    <SetupStep
      step={1}
      title="Connect so you can work on your tasks"
      description={
        <>
          Your token is kept encrypted on this device.{' '}
          <Link
            href="/help"
            className="font-semibold text-foreground underline underline-offset-4"
          >
            Help guide
          </Link>
        </>
      }
    >
      {children}
    </SetupStep>
  );
}

/** The first step before the form works, as part of the page itself. */
export function SetupPlaceholder() {
  return (
    <SetupPage>
      <ConnectStep>
        <div role="status" className="space-y-5">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-control-lg w-full rounded-full" />
          <span className="sr-only">Loading…</span>
        </div>
      </ConnectStep>
    </SetupPage>
  );
}

export function SetupStep({
  step,
  title,
  description,
  children,
}: {
  step: 1 | 2;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-lg space-y-5">
      <header className="flex flex-col items-center gap-2 text-center">
        <BrandMark size={64} className="mb-2" />
        <p className="text-label text-action">Step {step} of 2</p>
        <h1 className="text-title text-balance">{title}</h1>
        <p className="text-balance text-muted-foreground">{description}</p>
      </header>
      <div className="space-y-5 rounded-xl bg-card p-panel">{children}</div>
    </div>
  );
}
