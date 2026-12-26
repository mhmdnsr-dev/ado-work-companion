'use client';

import { ChevronsUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';

import {
  filterOptions,
  SearchableList,
  type SearchableSelectOption,
} from '@/components/shared/searchable-list';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export type { SearchableSelectOption };

export function SearchableSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  emptyText = 'No matches',
  disabled = false,
  allowClear = false,
  clearLabel = 'Any',
}: {
  id?: string;
  /** The field's name. Read out with the value, such as "Team: Shop Team". */
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  allowClear?: boolean;
  clearLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = options.find((option) => option.value === value);
  const displayLabel = selected?.label ?? (allowClear ? clearLabel : placeholder);
  const listed = useMemo(
    () => [
      ...(allowClear && !query.trim() ? [{ value: '', label: clearLabel }] : []),
      ...filterOptions(options, query),
    ],
    [allowClear, clearLabel, options, query],
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery('');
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
          aria-label={`${label}: ${displayLabel}`}
          disabled={disabled}
          className="touch-target h-11 w-full justify-between border-input px-4 font-normal"
        >
          <span className={cn('truncate', !selected && 'text-muted-foreground')}>
            {displayLabel}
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
          query={query}
          onQueryChange={setQuery}
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          options={listed}
          selected={[value]}
          onPick={(next) => {
            onChange(next);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
