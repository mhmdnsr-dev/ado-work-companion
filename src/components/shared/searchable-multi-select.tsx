'use client';

import { ChevronsUpDown, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import {
  filterOptions,
  SearchableList,
  type SearchableSelectOption,
} from '@/components/shared/searchable-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export function SearchableMultiSelect({
  id,
  label,
  values,
  onChange,
  options,
  selectedOptions = [],
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  emptyText = 'No matches',
  disabled = false,
  loading = false,
  query,
  onQueryChange,
  filterLocally = true,
}: {
  id?: string;
  /** The field's name. Read out with how many are selected. */
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  options: SearchableSelectOption[];
  /** Keeps labels for selected values that may fall out of the current options list. */
  selectedOptions?: SearchableSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  loading?: boolean;
  query?: string;
  onQueryChange?: (query: string) => void;
  filterLocally?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [internalQuery, setInternalQuery] = useState('');
  const search = query ?? internalQuery;

  function setSearch(next: string) {
    if (onQueryChange) onQueryChange(next);
    else setInternalQuery(next);
  }

  const optionByValue = useMemo(() => {
    const map = new Map<string, SearchableSelectOption>();
    for (const option of selectedOptions) map.set(option.value, option);
    for (const option of options) map.set(option.value, option);
    return map;
  }, [options, selectedOptions]);

  const selected = useMemo(
    () =>
      values.map(
        (value) =>
          optionByValue.get(value) ?? {
            value,
            label: `#${value}`,
          },
      ),
    [optionByValue, values],
  );

  const filtered = useMemo(
    () => (filterLocally ? filterOptions(options, search) : options),
    [filterLocally, options, search],
  );
  const summary = selected.length === 0 ? placeholder : `${selected.length} selected`;

  function toggle(value: string) {
    if (values.includes(value)) {
      onChange(values.filter((entry) => entry !== value));
      return;
    }
    onChange([...values, value]);
  }

  return (
    <div className="space-y-2">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next && !onQueryChange) setInternalQuery('');
        }}
        modal
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-label={`${label}: ${summary}`}
            disabled={disabled}
            className="touch-target h-11 w-full justify-between border-input px-4 font-normal"
          >
            <span
              className={cn('truncate', selected.length === 0 && 'text-muted-foreground')}
            >
              {summary}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-60" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-2"
          align="start"
          aria-label={label}
        >
          <SearchableList
            label={label}
            query={search}
            onQueryChange={setSearch}
            searchPlaceholder={searchPlaceholder}
            emptyText={emptyText}
            loading={loading}
            options={filtered}
            selected={values}
            multiple
            onPick={toggle}
          />
        </PopoverContent>
      </Popover>

      {selected.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {selected.map((option) => (
            <li key={option.value}>
              <Badge
                variant="secondary"
                className="h-9 gap-1 ps-3 pe-1"
                title={option.label}
              >
                <span className="max-w-[14rem] truncate" title={option.label}>
                  {option.label}
                </span>
                <button
                  type="button"
                  className="relative grid size-7 place-items-center rounded-full before:absolute before:-inset-2 before:content-[''] hover:bg-card"
                  aria-label={`Remove ${option.label}`}
                  disabled={disabled}
                  onClick={() => toggle(option.value)}
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
