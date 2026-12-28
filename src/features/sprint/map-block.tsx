'use client';

import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';

import {
  remainingHours,
  fieldString,
  workItemNudge,
  type SprintProgressCategory,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { PersonAvatar } from '@/components/shared/person-avatar';
import { doneShare } from '@/features/work-items/hours-meter';
import { TypeGlyph } from '@/features/work-items/type-chip';
import { useDismissedNudges } from '@/features/work-items/use-dismissed-nudges';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/** One task on the map: hours left, over a colour that rises as hours are logged. */
export function MapBlock({
  item,
  category,
  typeLookup,
  stateLookup,
  owner,
  mine,
  selected,
  onSelect,
}: {
  item: WorkItem;
  category: SprintProgressCategory;
  typeLookup: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  /** Set when several people are on the board. Empty for unassigned work. */
  owner?: string;
  mine: boolean;
  selected: boolean;
  onSelect: (id: number) => void;
}) {
  const { isDismissed } = useDismissedNudges();
  const ref = useRef<HTMLButtonElement>(null);
  // It also moves to another column while chosen, so follow it there.
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selected, category]);

  const id = item.id!;
  const type = fieldString(item, 'System.WorkItemType');
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const left = remainingHours(item);
  const done = category === 'completed';
  const stuck = mine && workItemNudge(item, stateLookup) != null && !isDismissed(item);

  return (
    <button
      ref={ref}
      type="button"
      data-block={id}
      aria-pressed={selected}
      onClick={() => onSelect(id)}
      aria-label={[
        `${type} ${id}: ${title}`,
        fieldString(item, 'System.State'),
        owner === undefined ? null : owner || 'Unassigned',
        left == null ? null : `${formatHours(left)} hours left`,
        stuck ? 'needs a look' : null,
      ]
        .filter(Boolean)
        .join(', ')}
      className={cn(
        'relative isolate flex min-h-control-md w-full scroll-mt-40 scroll-mb-80 flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 overflow-hidden rounded-md bg-tone-soft p-1 text-label tabular-nums [--icon-cut:var(--tone-soft)] focus-visible:rounded-md md:justify-start md:p-2.5',
        selected && 'ring-3 ring-foreground ring-offset-2 ring-offset-card',
      )}
    >
      <span
        aria-hidden
        data-slot="hours-fill"
        className="absolute inset-x-0 bottom-0 -z-raised bg-tone-fill transition-[height] duration-slow ease-emphasized"
        style={{ height: `${done ? 100 : (doneShare(item) ?? 0)}%` }}
      />
      {/* Wide enough for the title only from md. */}
      <span
        dir="auto"
        className="line-clamp-3 w-full text-left font-semibold break-words max-md:hidden"
      >
        {title}
      </span>
      {owner === undefined ? null : (
        <PersonAvatar name={owner} size="sm" className="size-6 bg-card" />
      )}
      {type.trim().toLowerCase() === 'task' ? null : (
        <TypeGlyph type={type} typeLookup={typeLookup} />
      )}
      {done ? (
        <Check className="size-4" strokeWidth={3} aria-hidden />
      ) : (
        <span className="whitespace-nowrap">
          {left == null ? '–' : `${formatHours(left)} h`}
        </span>
      )}
      {stuck ? (
        <span
          aria-hidden
          className="absolute top-1 right-1 size-2.5 rounded-full border-2 border-card bg-alert"
        />
      ) : null}
    </button>
  );
}
