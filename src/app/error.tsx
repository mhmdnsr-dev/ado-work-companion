'use client';

import { CrashScreen } from '@/components/shared/crash-screen';

/** The navigation, or a page without it, stopped working. */
export default function PageError() {
  return (
    <main id="main-content" tabIndex={-1}>
      <CrashScreen />
    </main>
  );
}
