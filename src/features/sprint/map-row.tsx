'use client';

import { useEffect, useRef } from 'react';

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

/** A state's own colour, with text that can be read on it. */
const BLOCK_CLASS: Record<SprintProgressCategory, string> = {
  proposed: 'bg-state-proposed text-card',
  inProgress: 'bg-state-in-progress text-card',
  resolved: 'bg-state-resolved text-warning-foreground',
  completed: 'bg-state-completed text-warning-foreground',
};

/** One task on the map: its title, and its hours left in the column of its state. */
export function MapRow({
  item,
  category,
  columns,
  typeLookup,
  stateLookup,
  owner,
  mine,
  selected,
  onSelect,
}: {
  item: WorkItem;
  category: SprintProgressCategory;
  columns: readonly SprintProgressCategory[];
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
  // It also moves to another place in its story while chosen, so follow it there.
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selected, category]);

  const id = item.id!;
  const type = fieldString(item, 'System.WorkItemType');
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const left = remainingHours(item);
  const done = category === 'completed';
  const hours = done ? 'Done' : left == null ? '–' : `${formatHours(left)} h`;
  // Resolved keeps its own colour: it waits for someone else, whatever is logged.
  const share = done || category === 'resolved' ? 0 : (doneShare(item) ?? 0);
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
        'flex w-full scroll-mt-40 scroll-mb-80 flex-col gap-1.5 px-3 pt-2 pb-2.5 text-left transition-colors focus-visible:rounded-lg focus-visible:ring-offset-0 focus-visible:ring-inset',
        selected ? 'bg-accent [--icon-cut:var(--accent)]' : 'hover:bg-muted/60',
      )}
    >
      <span className="flex w-full items-start gap-2">
        <TypeGlyph type={type} typeLookup={typeLookup} className="mt-0.5 size-5" />
        <span dir="auto" className="line-clamp-2 min-w-0 flex-1 text-item break-words">
          {title}
        </span>
        {stuck ? (
          <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full bg-alert" />
        ) : null}
        {owner === undefined ? null : (
          <PersonAvatar name={owner} size="sm" className="size-6" />
        )}
      </span>
      <span
        aria-hidden
        className="grid w-full gap-1"
        style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
      >
        {columns.map((column) =>
          column === category ? (
            <span
              key={column}
              data-slot="state-block"
              className={cn(
                'relative grid min-h-7 place-items-center overflow-hidden rounded-full text-micro whitespace-nowrap tabular-nums',
                BLOCK_CLASS[category],
              )}
            >
              {hours}
              {share > 0 ? (
                // The same words again, in a colour that can be read on the fill.
                <span
                  data-slot="hours-fill"
                  className="absolute inset-0 grid place-items-center bg-hours text-warning-foreground transition-[clip-path] duration-slow ease-emphasized"
                  style={{ clipPath: `inset(0 ${100 - share}% 0 0)` }}
                >
                  {hours}
                </span>
              ) : null}
            </span>
          ) : (
            <span key={column} className="min-h-7 rounded-full bg-muted" />
          ),
        )}
      </span>
    </button>
  );
}
