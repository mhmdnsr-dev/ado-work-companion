'use client';

import { ExternalLink } from 'lucide-react';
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
import {
  resolvePatCookieLifetime,
  type ConnectionForm,
} from '@/features/config/use-connection-form';
import { Disclosure } from '@/features/work-items/disclosure';

/** Where the tasks are, and the token that opens them. */
export function AccessFields({ connection }: { connection: ConnectionForm }) {
  const { form, hasServerPat } = connection;
  return (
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
              aria-describedby="organization-hint organization-error"
              placeholder="contoso"
              autoComplete="organization"
              aria-invalid={fieldState.invalid}
              className="touch-target h-11"
            />
            <FieldDescription id="organization-hint" className="wrap-anywhere">
              {`The name in https://dev.azure.com/{organization}`}
            </FieldDescription>
            {fieldState.invalid ? (
              <FieldError id="organization-error" errors={[fieldState.error]} />
            ) : null}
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
                ? 'Saved. Leave blank to keep it, or enter a new one.'
                : 'It needs Work Items (Read & write) and Project and Team (Read).'}{' '}
              <a
                className="inline-flex items-center gap-1 font-semibold text-foreground"
                href="https://learn.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate"
                target="_blank"
                rel="noopener noreferrer"
              >
                How to get a token
                <ExternalLink className="size-3.5 opacity-70" aria-hidden />
              </a>
            </FieldDescription>
            {fieldState.invalid ? (
              <FieldError id="pat-error" errors={[fieldState.error]} />
            ) : null}
          </Field>
        )}
      />
    </FieldGroup>
  );
}

export function ProjectField({
  connection,
  showError = true,
}: {
  connection: ConnectionForm;
  /** Off when the screen already says why loading failed. */
  showError?: boolean;
}) {
  const {
    form,
    projects,
    projectsError,
    projectsLoading,
    canCallApi,
    markProjectTouched,
    onLoadProjects,
  } = connection;
  return (
    <Controller
      name="project"
      control={form.control}
      render={({ field }) => (
        <Field>
          <FieldLabel htmlFor="project-combobox">Project</FieldLabel>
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
            showError={showError}
            onRefresh={() => void onLoadProjects()}
            disabled={!canCallApi && projects.length === 0}
            allowManualEntry
          />
        </Field>
      )}
    />
  );
}

/** What almost nobody changes: how long the token is kept, and the API version. */
export function MoreConnectionFields({
  connection,
  level,
}: {
  connection: ConnectionForm;
  /** Its heading's level: 2 in setup, 3 inside the Settings card. */
  level: 2 | 3;
}) {
  const { form, patCookieLifetime } = connection;
  const lifetime = resolvePatCookieLifetime(patCookieLifetime);
  return (
    <Disclosure
      level={level}
      title="More options"
      hint={PAT_COOKIE_LIFETIME_OPTIONS.find(({ value }) => value === lifetime)?.label}
      className="rounded-lg bg-muted"
    >
      <FieldGroup>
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
                    className="touch-target h-11 w-full"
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
                  After that you enter it again. The token’s own end date in Azure DevOps
                  doesn’t change.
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

        <Controller
          name="apiVersion"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="apiVersion">API Version</FieldLabel>
              <Input
                {...field}
                id="apiVersion"
                aria-describedby="apiVersion-hint apiVersion-error"
                placeholder={ADO_API.DEFAULT_VERSION}
                aria-invalid={fieldState.invalid}
                className="touch-target h-11 font-mono"
              />
              <FieldDescription id="apiVersion-hint">
                Keep {ADO_API.DEFAULT_VERSION} unless an API requires another version.
              </FieldDescription>
              {fieldState.invalid ? (
                <FieldError id="apiVersion-error" errors={[fieldState.error]} />
              ) : null}
            </Field>
          )}
        />
      </FieldGroup>
    </Disclosure>
  );
}
