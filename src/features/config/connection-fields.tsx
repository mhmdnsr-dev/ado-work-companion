'use client';

import { ChevronRight, ExternalLink } from 'lucide-react';
import { Controller } from 'react-hook-form';

import { ADO_API, PAT_COOKIE_LIFETIME_OPTIONS } from '@core/constants';
import { PatInput } from '@/components/shared/pat-input';
import { ProjectCombobox } from '@/components/shared/project-combobox';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  resolvePatCookieLifetime,
  type ConnectionForm,
} from '@/features/config/use-connection-form';

export function ConnectionFields({
  connection,
  formId,
}: {
  connection: ConnectionForm;
  /** Lets the Save button sit outside the form. */
  formId: string;
}) {
  const {
    form,
    projects,
    projectsError,
    projectsLoading,
    hasServerPat,
    canCallApi,
    patCookieLifetime,
    markProjectTouched,
    onSave,
    onLoadProjects,
  } = connection;
  return (
    <form id={formId} onSubmit={form.handleSubmit(onSave)} className="space-y-6">
      <FieldGroup>
        <Controller
          name="organization"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="organization">Organization</FieldLabel>
              <Input
                {...field}
                id="organization"
                placeholder="contoso"
                autoComplete="organization"
                aria-invalid={fieldState.invalid}
                className="touch-target h-11"
              />
              <FieldDescription className="wrap-anywhere">
                {`The name in https://dev.azure.com/{organization}`}
              </FieldDescription>
              {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
            </Field>
          )}
        />

        <Controller
          name="pat"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="pat">Personal Access Token</FieldLabel>
              <PatInput
                id="pat"
                value={field.value}
                onChange={field.onChange}
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription id="pat-hint">
                {hasServerPat
                  ? 'Leave blank to keep your saved token, or enter a new one to replace it.'
                  : 'Required. Create a token in Azure DevOps with at least Project (Read) access.'}{' '}
                <a
                  className="inline-flex items-center gap-1 font-medium text-foreground"
                  href="https://learn.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  How to get a token
                  <ExternalLink className="size-3.5 opacity-70" aria-hidden />
                </a>
              </FieldDescription>
              {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
            </Field>
          )}
        />

        <Controller
          name="patCookieLifetime"
          control={form.control}
          render={({ field }) => {
            const lifetime = resolvePatCookieLifetime(field.value);
            return (
              <Field>
                <FieldLabel htmlFor="patCookieLifetime">
                  Remember token on this device
                </FieldLabel>
                <Select value={lifetime} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="patCookieLifetime"
                    className="touch-target h-11 w-full max-w-xs"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAT_COOKIE_LIFETIME_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldDescription>
                  Controls how long this app keeps the encrypted token cookie — not the
                  expiry date of the PAT in Azure DevOps.
                </FieldDescription>
              </Field>
            );
          }}
        />

        {patCookieLifetime === 'forever' ? (
          <Alert>
            <AlertTitle>Long-lived device session</AlertTitle>
            <AlertDescription>
              Forever keeps the token cookie on this browser for as long as the browser
              allows (often about a year). Prefer a shorter window on shared machines, and
              use Reset when you are done.
            </AlertDescription>
          </Alert>
        ) : null}

        <Separator />

        <Controller
          name="project"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="project-combobox">Project (optional)</FieldLabel>
              <ProjectCombobox
                id="project-combobox"
                value={field.value}
                onChange={(value) => {
                  markProjectTouched();
                  field.onChange(value);
                }}
                projects={projects}
                loading={projectsLoading}
                error={projectsError}
                onRefresh={() => void onLoadProjects()}
                disabled={!canCallApi && projects.length === 0}
                allowManualEntry
              />
              <FieldDescription>
                Choose a project after connecting, or type a name manually. Leave empty to
                use organization-wide APIs.
              </FieldDescription>
            </Field>
          )}
        />
        <ApiVersionField connection={connection} />
      </FieldGroup>
    </form>
  );
}

/** Named for what's inside, with its value: a bare "Advanced" said nothing. */
function ApiVersionField({ connection }: { connection: ConnectionForm }) {
  const { form, apiVersion } = connection;
  return (
    <details className="group rounded-lg bg-muted">
      <summary className="touch-target flex cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
          aria-hidden
        />
        <span className="flex-1">API version</span>
        <span className="font-mono text-xs font-normal text-muted-foreground">
          {apiVersion || ADO_API.DEFAULT_VERSION}
        </span>
      </summary>
      <div className="px-3 pt-1 pb-3">
        <Controller
          name="apiVersion"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="apiVersion">API Version</FieldLabel>
              <Input
                {...field}
                id="apiVersion"
                placeholder={ADO_API.DEFAULT_VERSION}
                aria-invalid={fieldState.invalid}
                className="touch-target h-11 font-mono"
              />
              <FieldDescription>
                Keep {ADO_API.DEFAULT_VERSION} unless an API requires another version.
              </FieldDescription>
              {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
            </Field>
          )}
        />
      </div>
    </details>
  );
}
