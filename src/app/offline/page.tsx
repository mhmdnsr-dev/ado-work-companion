import type { Metadata } from 'next';
import Link from 'next/link';
import { WifiOff } from 'lucide-react';

import { APP_INFO } from '@core/constants';

export const metadata: Metadata = {
  title: 'Offline',
  description: `You are offline. Reconnect to continue using ${APP_INFO.name}.`,
  robots: { index: false, follow: false },
};

/**
 * Offline shell shown when a navigated document cannot be fetched.
 * Kept outside authenticated route groups so it never requires a PAT cookie.
 */
export default function OfflinePage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col items-center justify-center gap-6 px-6 py-16 text-center"
    >
      <span
        aria-hidden
        className="grid size-20 place-items-center rounded-full bg-primary text-primary-foreground"
      >
        <WifiOff className="size-9" strokeWidth={2.25} />
      </span>
      <div className="space-y-2">
        <h1 className="text-title">You’re offline</h1>
        <p className="text-muted-foreground">
          {APP_INFO.shortName} needs a connection to reach Azure DevOps. Nothing you saved
          is lost.
        </p>
      </div>
      <Link
        href="/"
        className="inline-flex h-control-lg items-center justify-center rounded-full bg-primary px-8 text-item text-primary-foreground focus-visible:rounded-full"
      >
        Try again
      </Link>
    </main>
  );
}
