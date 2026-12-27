'use client';

import type { ReactNode } from 'react';
import { Loader2, RotateCcw, TriangleAlert, type LucideIcon } from 'lucide-react';

import { AdoClientError } from '@core/types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Nothing to show: say why, and offer the one action that helps. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('flex flex-col items-center gap-1 px-6 py-10 text-center', className)}
    >
      {Icon ? (
        <span className="mb-3 grid size-14 place-items-center rounded-lg bg-accent">
          <Icon className="size-7 text-action" aria-hidden />
        </span>
      ) : null}
      <p className="text-item text-balance">{title}</p>
      {description ? (
        <p className="max-w-sm text-meta text-pretty text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** A failed load: the message, ADO's suggestions when it gives any, and Retry. */
export function ErrorState({
  title,
  error,
  onRetry,
  retrying = false,
  className,
}: {
  title: string;
  error: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}) {
  const message = error instanceof Error ? error.message : 'Something went wrong.';
  const suggestions = error instanceof AdoClientError ? error.suggestions : [];
  return (
    <div role="alert" className={cn('flex gap-3 rounded-xl bg-card p-4', className)}>
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-destructive/12 text-destructive">
        <TriangleAlert className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-item">{title}</p>
        <p className="text-meta break-words">{message}</p>
        {suggestions.length > 0 ? (
          <ul className="list-disc space-y-1 ps-4 text-meta text-muted-foreground">
            {suggestions.map((suggestion) => (
              <li key={suggestion}>{suggestion}</li>
            ))}
          </ul>
        ) : null}
        {onRetry ? (
          <Button
            type="button"
            variant="secondary"
            className="mt-2 h-11 w-fit gap-2"
            disabled={retrying}
            onClick={onRetry}
          >
            {retrying ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RotateCcw className="size-4" />
            )}
            Retry
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** Loading placeholder shaped like tree rows, so the page doesn't jump on load. */
export function RowsSkeleton({
  rows = 6,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      aria-busy
      aria-label="Loading"
      className={cn('overflow-hidden rounded-xl bg-card', className)}
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 border-b border-border/70 px-4 py-3 last:border-b-0"
        >
          <Skeleton className="size-4 rounded-sm" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4" style={{ width: `${55 + ((index * 17) % 35)}%` }} />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-4 w-10" />
        </div>
      ))}
    </div>
  );
}
