'use client';

import { useEffect, useRef } from 'react';

import { Button } from '@/components/ui/button';
import type { Selection } from '@/hooks';

/** Starts selecting; while selecting, ticks or unticks the whole list. */
export function SelectButton({
  selection,
  ids,
  list,
}: {
  selection: Selection;
  /** The rows "Select all" is about. */
  ids: readonly number[];
  /** What the list is called, for screen readers. */
  list: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const wasActive = useRef(false);
  const { active } = selection;
  useEffect(() => {
    // The bar that had the focus is gone.
    if (wasActive.current && !active && document.activeElement === document.body)
      ref.current?.focus();
    wasActive.current = active;
  }, [active]);

  const all = ids.length > 0 && ids.every((id) => selection.ids.has(id));
  const label = !active ? 'Select' : all ? 'Select none' : 'Select all';
  return (
    <Button
      ref={ref}
      type="button"
      variant="ghost"
      aria-label={`${label}: ${list}`}
      onClick={() => (active ? selection.setAll(ids, !all) : selection.start())}
      className="-me-1 h-control shrink-0 px-3 text-action"
    >
      {label}
    </Button>
  );
}
