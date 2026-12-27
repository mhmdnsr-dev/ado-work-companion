'use client';

import { PlugZap } from 'lucide-react';

import { useConnection } from '@/components/providers';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ConnectionActions } from '@/features/config/connection-actions';
import {
  AccessFields,
  MoreConnectionFields,
  ProjectField,
} from '@/features/config/connection-fields';
import { ConnectionSetup } from '@/features/config/connection-setup';
import { useConnectionForm } from '@/features/config/use-connection-form';
import { Disclosure } from '@/features/work-items/disclosure';
import { cn } from '@/lib/utils';

const FORM_ID = 'ado-settings-config-form';

interface ConfigurationFormProps {
  /** `setup` is the first-run screen; `settings` is the card in Settings. */
  mode?: 'setup' | 'settings';
  onResetComplete?: () => void;
}

export function ConfigurationForm(props: ConfigurationFormProps) {
  const { hydrated } = useConnection();
  // Mounted only once settings are loaded, so the form starts with what's saved.
  if (!hydrated) return <Skeleton className="h-20 w-full rounded-xl" />;
  return <LoadedConfigurationForm {...props} />;
}

function LoadedConfigurationForm({
  mode = 'setup',
  onResetComplete,
}: ConfigurationFormProps) {
  const isSettings = mode === 'settings';
  const connection = useConnectionForm({ isSettings, onResetComplete });
  const { settings } = useConnection();
  if (!isSettings) return <ConnectionSetup connection={connection} />;

  const { health, form } = connection;
  const failed = health.status === 'failed';
  const project = settings.project?.trim();
  return (
    <Disclosure
      level={2}
      title={
        <span className="flex items-center gap-3 py-4 ps-1">
          <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-accent text-action">
            <PlugZap className="size-5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-heading">Connection</span>{' '}
            <span className="block text-meta break-words text-muted-foreground">
              {project || 'No project'} in {settings.organization}
            </span>
          </span>
        </span>
      }
      hint={
        failed ? (
          <Badge variant="destructive">Failed</Badge>
        ) : health.status === 'connected' ? (
          <Badge className="bg-success text-success-foreground">Connected</Badge>
        ) : undefined
      }
      // Closed while it works. Open when there's something to put right.
      defaultOpen={failed || !project}
    >
      <div className="space-y-5">
        {health.message ? (
          <p className={cn('text-meta', failed && 'text-destructive')}>
            {health.message}
          </p>
        ) : null}
        <form
          id={FORM_ID}
          onSubmit={form.handleSubmit(connection.onSave)}
          className="space-y-5"
        >
          <ProjectField connection={connection} />
          <AccessFields connection={connection} />
          <MoreConnectionFields level={3} connection={connection} />
        </form>
        <ConnectionActions connection={connection} formId={FORM_ID} />
      </div>
    </Disclosure>
  );
}
