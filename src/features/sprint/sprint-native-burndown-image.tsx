'use client';

import { useState, type ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

/** Azure DevOps's own chart picture. Not every team has one, hence the fallback. */
export function SprintNativeBurndownImage({
  chartPath,
  fallback,
  className,
}: {
  chartPath: string;
  fallback: ReactNode;
  className?: string;
}) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  if (status === 'error') {
    return fallback;
  }

  return (
    <div className={className}>
      {status === 'loading' ? (
        <Skeleton className="h-56 w-full rounded-lg" aria-hidden />
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={chartPath}
        alt="Sprint burndown chart from Azure DevOps"
        className={status === 'loaded' ? 'h-auto w-full rounded-lg' : 'sr-only'}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
      />
    </div>
  );
}
