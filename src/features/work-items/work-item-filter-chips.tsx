'use client';

import { X } from 'lucide-react';

export interface ActiveFilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

/**
 * Active filters as removable chips. Scrolls sideways on phones rather than
 * wrapping into a tall block above the list.
 */
export function WorkItemFilterChips({
  chips,
  total = chips.length,
  onClearAll,
}: {
  chips: ActiveFilterChip[];
  /** All active filters, when some of them show elsewhere. */
  total?: number;
  onClearAll: () => void;
}) {
  if (chips.length === 0) return null;
  return (
    <ul
      aria-label="Active filters"
      className="-mx-page flex scrollbar-none gap-2 overflow-x-auto px-page py-1 md:mx-0 md:flex-wrap md:px-0"
    >
      {chips.map((chip) => (
        <li key={chip.key} className="shrink-0">
          {/* The ::before extends the hit area to 44px without a taller chip. */}
          <button
            type="button"
            aria-label={`Remove filter: ${chip.label}`}
            onClick={chip.onRemove}
            className="relative flex h-9 max-w-64 items-center gap-1.5 rounded-full bg-secondary ps-3 pe-2 text-micro text-secondary-foreground transition-colors before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] hover:bg-accent"
          >
            <span className="truncate">{chip.label}</span>
            <X className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          </button>
        </li>
      ))}
      {total > 1 ? (
        <li className="shrink-0">
          <button
            type="button"
            onClick={onClearAll}
            className="relative h-9 px-2 text-micro text-action before:absolute before:inset-x-0 before:-inset-y-1 before:content-[''] hover:underline"
          >
            Clear all
          </button>
        </li>
      ) : null}
    </ul>
  );
}
