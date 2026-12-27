'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { useConnection } from '@/components/providers';

/**
 * Protects daily-work routes: unconfigured sessions go to /settings.
 */
export function RequireConfiguration({
  fallback,
  children,
}: {
  /** Shown until this device's settings are read. */
  fallback: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const { hydrated, isConfigured } = useConnection();

  useEffect(() => {
    if (!hydrated) return;
    if (!isConfigured) {
      router.replace('/settings');
    }
  }, [hydrated, isConfigured, router]);

  if (!hydrated) return fallback;

  if (!isConfigured) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6" role="status">
        <p className="text-meta text-muted-foreground">Redirecting to configuration…</p>
      </div>
    );
  }

  return children;
}
