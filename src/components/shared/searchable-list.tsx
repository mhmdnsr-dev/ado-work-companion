'use client';

import { Check, Loader2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
}

export function filterOptions(options: SearchableSelectOption[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter(
    (option) =>
      option.label.toLowerCase().includes(q) ||
      option.description?.toLowerCase().includes(q) ||
      option.value.toLowerCase().includes(q),
  );
}

/**
 * A search box over a list of options. Focus stays in the box: the arrow keys
 * move through the options and Enter picks one (the ARIA combobox pattern).
 */
export function SearchableList({
  label,
  query,
  onQueryChange,
  searchPlaceholder,
  emptyText,
  loading = false,
  options,
  selected,
  multiple = false,
  onPick,
}: {
  /** What is being chosen, for screen readers. */
  label: string;
  query: string;
  onQueryChange: (query: string) => void;
  searchPlaceholder: string;
  emptyText: string;
  loading?: boolean;
  options: SearchableSelectOption[];
  selected: readonly string[];
  multiple?: boolean;
  onPick: (value: string) => void;
}) {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      options.findIndex((option) => selected.includes(option.value)),
    ),
  );
  const shown = loading ? [] : options;
  /** Nothing to choose, apart from the option that clears the field. */
  const nothing = shown.every((option) => option.value === '');
  const current = Math.min(active, shown.length - 1);

  useEffect(() => {
    listRef.current?.children[current]?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  function onKeyDown(event: KeyboardEvent) {
    // Enter also confirms a word while typing with an input method.
    if (event.nativeEvent.isComposing || shown.length === 0) return;
    if (event.key === 'ArrowDown') setActive((current + 1) % shown.length);
    else if (event.key === 'ArrowUp')
      setActive((current - 1 + shown.length) % shown.length);
    else if (event.key === 'Enter') onPick(shown[current]!.value);
    else return;
    event.preventDefault();
  }

  return (
    <div onWheel={(event) => event.stopPropagation()}>
      <Input
        role="combobox"
        aria-label={`Search: ${label}`}
        aria-expanded
        aria-autocomplete="list"
        aria-controls={`${id}-list`}
        aria-activedescendant={current >= 0 ? `${id}-${current}` : undefined}
        value={query}
        onChange={(event) => {
          onQueryChange(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        placeholder={searchPlaceholder}
        className="touch-target mb-2 h-control"
        autoFocus
      />
      <ul
        ref={listRef}
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        aria-multiselectable={multiple || undefined}
        className="max-h-56 overflow-y-auto overscroll-contain"
      >
        {shown.map((option, index) => {
          const chosen = selected.includes(option.value);
          return (
            <li
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={chosen}
              title={option.label}
              // Keeps focus, and the phone keyboard, in the search box.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(option.value)}
              className={cn(
                'flex min-h-control w-full items-center gap-2 rounded-md px-2 py-2 text-left text-meta hover:bg-muted',
                index === current && 'bg-muted',
              )}
            >
              <Check
                className={cn('size-4 shrink-0', chosen ? 'opacity-100' : 'opacity-0')}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{option.label}</span>
                {option.description ? (
                  <span
                    className="block truncate text-meta text-muted-foreground"
                    title={option.description}
                  >
                    {' '}
                    {option.description}
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
      <p
        role="status"
        className={cn(
          'flex items-center gap-2 text-meta text-muted-foreground',
          nothing && 'px-2 py-3',
        )}
      >
        {loading ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Searching…
          </>
        ) : nothing ? (
          emptyText
        ) : null}
      </p>
    </div>
  );
}
