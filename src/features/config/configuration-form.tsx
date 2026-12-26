'use client';

import Link from 'next/link';

import { cn } from '@/lib/utils';
import { useConnection } from '@/components/providers';
import { BrandMark } from '@/components/brand';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ConnectionActions } from '@/features/config/connection-actions';
import { ConnectionFields } from '@/features/config/connection-fields';
import { useConnectionForm } from '@/features/config/use-connection-form';

function statusBadge(status: string) {
  switch (status) {
    case 'connected':
      return <Badge className="bg-success text-success-foreground">Connected</Badge>;
    case 'failed':
      return <Badge variant="destructive">Failed</Badge>;
    case 'unconfigured':
      return <Badge variant="secondary">Not configured</Badge>;
    default:
      return <Badge variant="outline">Unknown</Badge>;
  }
}

function ConfigurationFormSkeleton({ isSettings }: { isSettings: boolean }) {
  return (
    <Card className={isSettings ? 'w-full' : 'w-full max-w-2xl'}>
      <CardHeader>
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72" />
      </CardHeader>
      <CardContent className="space-y-4">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </CardContent>
    </Card>
  );
}

export function ConfigurationForm({
  mode = 'setup',
  onResetComplete,
}: {
  /** `setup` is the first-run Settings view; `settings` embeds the form in-app. */
  mode?: 'setup' | 'settings';
  onResetComplete?: () => void;
}) {
  const { hydrated } = useConnection();
  const isSettings = mode === 'settings';

  // Mount the form only after settings hydrate so org/project/lifetime autofill
  // from localStorage on first paint (same as a saved Settings session).
  if (!hydrated) {
    return <ConfigurationFormSkeleton isSettings={isSettings} />;
  }

  return <ConfigurationFormLoaded mode={mode} onResetComplete={onResetComplete} />;
}

function ConfigurationFormLoaded({
  mode,
  onResetComplete,
}: {
  mode: 'setup' | 'settings';
  onResetComplete?: () => void;
}) {
  const isSettings = mode === 'settings';
  const formId = isSettings ? 'ado-settings-config-form' : 'ado-config-form';
  const connection = useConnectionForm({ isSettings, onResetComplete });
  const { health, isConfigured } = connection;

  if (isSettings) {
    // Same card as the other Settings groups, with connection health beside its title.
    return (
      <section aria-labelledby="settings-connection" className="rounded-xl bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="settings-connection" className="text-lg font-bold">
            Connection
          </h2>
          {statusBadge(health.status)}
        </div>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Organization, project, and access token for this device.{' '}
          <Link
            href="/help"
            className="font-semibold text-foreground underline underline-offset-4"
          >
            Help guide
          </Link>
        </p>
        {health.message ? (
          <p
            className={cn(
              'mt-2 text-sm',
              health.status === 'failed' ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {health.message}
          </p>
        ) : null}
        <div className="mt-5 space-y-5">
          <ConnectionFields connection={connection} formId={formId} />
          <ConnectionActions
            connection={connection}
            formId={formId}
            isSettings={isSettings}
          />
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-5">
      <header className="space-y-3 text-center">
        <BrandMark size={64} className="mx-auto" />
        <h1 className="text-[1.75rem] leading-9 font-extrabold text-balance">
          {isConfigured
            ? 'Update your connection'
            : 'Connect so you can work on your tasks'}
        </h1>
        <p className="text-muted-foreground">
          Enter your Azure DevOps organization and an access token. The token is kept
          encrypted on this device.{' '}
          <Link
            href="/help"
            className="font-semibold text-foreground underline underline-offset-4"
          >
            Help guide
          </Link>
        </p>
      </header>

      {health.message ? (
        <Alert variant={health.status === 'failed' ? 'destructive' : 'default'}>
          <AlertTitle>
            {health.status === 'failed' ? 'Could not connect' : 'Connection'}
          </AlertTitle>
          <AlertDescription>{health.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="rounded-xl bg-card p-5">
        <ConnectionFields connection={connection} formId={formId} />
        <ConnectionActions
          connection={connection}
          formId={formId}
          isSettings={isSettings}
        />
      </div>
    </div>
  );
}
