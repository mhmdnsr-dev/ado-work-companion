'use client';

import { useState } from 'react';

import { fieldString, isPlannedToday, setPlannedToday } from '@core/domain';
import type { WorkItem } from '@core/types';

/** Unstarted tasks offered before "Show more". */
const FIRST = 3;

/**
 * Ticks for the text's Today part. The text itself says what is ticked, so
 * lines deleted by hand untick too, and ticking never undoes other edits.
 */
export function TodayPicker({
  started,
  upNext,
  text,
  onChange,
}: {
  started: WorkItem[];
  upNext: WorkItem[];
  text: string;
  onChange: (text: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? upNext : upNext.slice(0, FIRST);
  const hidden = upNext.length - shown.length;
  if (started.length + upNext.length === 0) return null;

  return (
    <fieldset>
      <legend className="text-lg font-bold">What’s on today?</legend>
      <ul className="mt-1">
        {[...started, ...shown].map((item) => (
          <li key={item.id}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1.5 text-[0.9375rem] leading-5">
              <input
                type="checkbox"
                className="size-5 shrink-0 cursor-pointer accent-action"
                checked={isPlannedToday(text, item)}
                onChange={(event) =>
                  onChange(setPlannedToday(text, item, event.target.checked))
                }
              />
              <span dir="auto" className="line-clamp-2 min-w-0 flex-1 break-words">
                {fieldString(item, 'System.Title') || 'Untitled'}
              </span>
              <span className="shrink-0 text-sm text-muted-foreground">
                {fieldString(item, 'System.State')}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {hidden > 0 ? (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="min-h-11 text-sm font-bold text-action"
        >
          Show {hidden} more from Up next
        </button>
      ) : null}
    </fieldset>
  );
}
