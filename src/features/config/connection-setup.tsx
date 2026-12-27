import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import Link from 'next/link';

import { BrandMark } from '@/components/brand';
import { ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { ResetButton } from '@/features/config/connection-actions';
import {
  AccessFields,
  MoreConnectionFields,
  ProjectField,
} from '@/features/config/connection-fields';
import type { ConnectionForm } from '@/features/config/use-connection-form';

const FORM_ID = 'ado-config-form';

/** First run, one question at a time: sign in, then pick the project. */
export function ConnectionSetup({ connection }: { connection: ConnectionForm }) {
  const { isConfigured, saving, projectsError } = connection;
  const saved = isConfigured && !saving;
  if (saved && !projectsError) return <ChooseProject connection={connection} />;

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
      {saved && projectsError ? (
        <ErrorState
          title="Could not connect"
          error={new Error(projectsError)}
          className="bg-muted"
        />
      ) : null}
      <form
        id={FORM_ID}
        onSubmit={connection.form.handleSubmit(connection.onSave)}
        className="space-y-5"
      >
        <AccessFields connection={connection} />
        <MoreConnectionFields level={2} connection={connection} />
        <Button type="submit" className="h-13 w-full text-item" disabled={saving}>
          {saving ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
          {saving ? 'Connecting…' : saved ? 'Try again' : 'Connect'}
        </Button>
      </form>
      {/* A token that can't list projects can still open one by name. */}
      {saved ? (
        <div className="space-y-3 border-t border-border pt-5">
          <ProjectField connection={connection} showError={false} />
          <ContinueButton connection={connection} variant="outline" />
          <ResetButton connection={connection} />
        </div>
      ) : null}
    </SetupStep>
  );
}

function ChooseProject({ connection }: { connection: ConnectionForm }) {
  const organization = connection.form.watch('organization');
  return (
    <SetupStep
      step={2}
      title="Choose your project"
      description={
        <span className="inline-flex items-center gap-1.5">
          <Check className="size-4 shrink-0 text-success" aria-hidden />
          Connected to {organization}
        </span>
      }
    >
      <ProjectField connection={connection} />
      <ContinueButton connection={connection} />
    </SetupStep>
  );
}

function ContinueButton({
  connection,
  variant,
}: {
  connection: ConnectionForm;
  variant?: 'outline';
}) {
  const router = useRouter();
  return (
    <Button
      type="button"
      variant={variant}
      className="h-13 w-full text-item"
      onClick={() =>
        void connection.saveChosenProject().then(() => router.push('/my-work'))
      }
    >
      Continue to My Work
      <ArrowRight className="size-5" aria-hidden />
    </Button>
  );
}

function SetupStep({
  step,
  title,
  description,
  children,
}: {
  step: 1 | 2;
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-lg space-y-5">
      <header className="flex flex-col items-center gap-2 text-center">
        <BrandMark size={64} className="mb-2" />
        <p className="text-label text-action">Step {step} of 2</p>
        <h1 className="text-title text-balance">{title}</h1>
        <p className="text-balance text-muted-foreground">{description}</p>
      </header>
      <div className="space-y-5 rounded-xl bg-card p-5">{children}</div>
    </div>
  );
}
