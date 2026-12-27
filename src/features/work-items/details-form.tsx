'use client';

import { useMemo, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import {
  flattenClassificationPaths,
  hasRichDescription,
  identityUniqueName,
  type WorkItemFormValues,
} from '@core/domain';
import type { IdentityRef, WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import {
  SearchableSelect,
  type SearchableSelectOption,
} from '@/components/shared/searchable-select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useTypeStates } from '@/features/work-items/use-type-states';
import type { WorkItemForm } from '@/features/work-items/use-work-item-form';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { WorkItemLinkFields } from '@/features/work-items/work-item-link-fields';

const PRIORITIES = ['1 — Critical', '2 — High', '3 — Medium', '4 — Low'];

/** Every other field, for the days a quick update isn't enough. */
export function DetailsForm({
  item,
  form,
  project,
  people,
  iterations,
  adoUrl,
}: {
  item: WorkItem;
  form: WorkItemForm;
  project: string;
  people: IdentityRef[];
  iterations: SearchableSelectOption[];
  adoUrl: string;
}) {
  const { api, settings } = useConnection();
  const { values, setValue } = form;
  const type = String(item.fields?.['System.WorkItemType'] ?? '');
  const statesQuery = useTypeStates(project, type);
  const areasQuery = useQuery({
    queryKey: adoQueryKeys.workItems.meta.classification(
      settings.organization,
      project,
      'areas',
    ),
    enabled: Boolean(api && project),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.getClassificationNode({
        project,
        structureGroup: 'areas',
        depth: 5,
        signal,
      });
    },
  });

  const withCurrent = (options: SearchableSelectOption[], value: string) =>
    !value || options.some((option) => option.value === value)
      ? options
      : [{ value, label: value }, ...options];
  const areas = useMemo(
    () =>
      flattenClassificationPaths(areasQuery.data?.data).map(({ path, name }) => ({
        value: path,
        label: name,
      })),
    [areasQuery.data?.data],
  );
  const states = (statesQuery.data?.data ?? []).map((state) => state.name);
  if (values.state && !states.includes(values.state)) states.unshift(values.state);

  function text(key: keyof WorkItemFormValues, label: string, hours = false) {
    return (
      <Field label={label} htmlFor={`wi-${key}`}>
        <Input
          id={`wi-${key}`}
          className="h-11"
          {...(hours
            ? { type: 'number', min: 0, step: 'any', inputMode: 'decimal' as const }
            : { dir: 'auto' })}
          value={values[key]}
          onChange={(event) => setValue(key, event.target.value)}
        />
      </Field>
    );
  }

  function picker(
    key: keyof WorkItemFormValues,
    label: string,
    options: SearchableSelectOption[],
    placeholder: string,
    clearable = false,
  ) {
    return (
      <Field label={label}>
        <SearchableSelect
          label={label}
          value={values[key]}
          onChange={(value) => setValue(key, value)}
          options={withCurrent(options, values[key])}
          placeholder={placeholder}
          searchPlaceholder={`Search ${label.toLowerCase()}…`}
          allowClear={clearable}
          clearLabel={placeholder}
        />
      </Field>
    );
  }

  return (
    <div className="space-y-4">
      {text('title', 'Title')}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="State" htmlFor="wi-state">
          <Select
            value={values.state}
            onValueChange={(value) => setValue('state', value)}
          >
            <SelectTrigger id="wi-state" className="h-11 w-full data-[size=default]:h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {states.map((state) => (
                <SelectItem key={state} value={state}>
                  {state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Priority" htmlFor="wi-priority">
          <Select
            value={values.priority}
            onValueChange={(value) => setValue('priority', value)}
          >
            <SelectTrigger
              id="wi-priority"
              className="h-11 w-full data-[size=default]:h-11"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((label) => (
                <SelectItem key={label} value={label[0]!}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {picker(
          'assignee',
          'Assigned to',
          people.map((person) => ({
            value: identityUniqueName(person),
            label: person.displayName || person.uniqueName || 'User',
            description: person.uniqueName,
          })),
          'Unassigned',
          true,
        )}
        {picker('iteration', 'Sprint', iterations, 'Not set')}
      </div>
      {hasHourFields(item) ? (
        <div className="grid grid-cols-3 gap-2">
          {text('originalEstimate', 'Estimate (h)', true)}
          {text('remainingWork', 'Left (h)', true)}
          {text('completedWork', 'Done (h)', true)}
        </div>
      ) : null}
      {picker('area', 'Area', areas, 'Not set')}
      {text('tags', 'Tags')}

      {hasRichDescription(item) ? (
        <p className="text-meta text-muted-foreground">
          The description has formatting, so it can only be edited in{' '}
          <a
            href={adoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-foreground underline underline-offset-2"
          >
            Azure DevOps
          </a>
          .
        </p>
      ) : (
        <Field label="Description" htmlFor="wi-description">
          <Textarea
            id="wi-description"
            dir="auto"
            rows={4}
            value={values.description}
            onChange={(event) => setValue('description', event.target.value)}
          />
        </Field>
      )}

      <WorkItemLinkFields
        project={project}
        excludeIds={item.id ? [item.id] : []}
        linkType={form.links.linkType}
        onLinkTypeChange={(linkType) =>
          form.setLinks({ linkType, linkedIds: linkType ? form.links.linkedIds : [] })
        }
        linkedIds={form.links.linkedIds}
        onLinkedIdsChange={(linkedIds) => form.setLinks({ ...form.links, linkedIds })}
      />
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
