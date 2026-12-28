'use client';

import { useSyncExternalStore } from 'react';

import { CrashScreen } from '@/components/shared/crash-screen';

import './globals.css';

const never = () => () => {};

/** The choice of `next-themes`, which doesn't run here. */
function prefersDark(): boolean {
  let theme: string | null = null;
  try {
    theme = localStorage.getItem('theme');
  } catch {
    // Storage is blocked: follow the phone.
  }
  if (theme === 'dark' || theme === 'light') return theme === 'dark';
  return matchMedia('(prefers-color-scheme: dark)').matches;
}

/** The app around every page stopped working, so this brings its own document. */
export default function GlobalError() {
  const dark = useSyncExternalStore(never, prefersDark, () => false);
  return (
    <html lang="en" className={dark ? 'dark' : undefined}>
      <body className="min-h-dvh" style={{ fontFamily: 'system-ui, sans-serif' }}>
        <title>ADO Work Companion</title>
        <main id="main-content">
          <CrashScreen />
        </main>
      </body>
    </html>
  );
}
