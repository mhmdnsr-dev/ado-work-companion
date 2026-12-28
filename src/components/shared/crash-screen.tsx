'use client';

import { RotateCcw, TriangleAlert } from 'lucide-react';

import { AUTHOR } from '@core/constants';
import { Button } from '@/components/ui/button';

/**
 * Shown when a screen stops working. Every way out loads the page again,
 * because after an update the old files of the app can be gone. It uses nothing
 * from the providers: they may be what stopped working.
 */
export function CrashScreen() {
  return (
    <div
      role="alert"
      className="mx-auto flex min-h-[70dvh] w-full max-w-lg flex-col items-center justify-center gap-6 px-6 py-10 text-center"
    >
      <span
        aria-hidden
        className="grid size-20 place-items-center rounded-full bg-destructive/12 text-destructive"
      >
        <TriangleAlert className="size-9" strokeWidth={2.25} />
      </span>
      <div className="space-y-2">
        <h1 className="text-title">This screen stopped working</h1>
        <p className="text-muted-foreground">
          What you saved is safe in Azure DevOps. Reload to continue.
        </p>
      </div>
      <div className="flex w-full max-w-64 flex-col gap-2.5">
        <Button
          type="button"
          size="lg"
          className="h-auto min-h-control-lg whitespace-normal"
          onClick={() => window.location.reload()}
        >
          <RotateCcw aria-hidden />
          Reload
        </Button>
        <Button
          asChild
          variant="outline"
          size="lg"
          className="h-auto min-h-control-lg whitespace-normal"
        >
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- loads the app again */}
          <a href="/">Go to the start page</a>
        </Button>
      </div>
      <p className="text-meta text-muted-foreground">
        Still happening?{' '}
        <a
          href={`mailto:${AUTHOR.email}`}
          className="touch-target font-semibold text-action underline underline-offset-4"
        >
          Send an email
        </a>{' '}
        saying what you did before it stopped.
      </p>
    </div>
  );
}
