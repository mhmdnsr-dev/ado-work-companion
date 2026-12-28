'use client';

import { Check } from 'lucide-react';

import {
  remainingHours,
  fieldString,
  workItemStateCategory,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { StoryMark } from '@/components/shared/story-mark';
import { useItemWaiting } from '@/features/offline/use-offline-queue';
import { WaitingMark } from '@/features/offline/waiting-changes';
import { ChangedMark } from '@/features/work-items/changed-since';
import { StateLabel } from '@/features/work-items/state-label';
import { TypeChip, TypeGlyph } from '@/features/work-items/type-chip';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/** The app's standard row for a work item: what it is, its title, hours left. */
export function WorkItemRow({
  item,
  typeLookup,
  stateLookup,
  meta,
  onOpen,
  selected,
  plain = false,
  bare = false,
  story,
  changed,
  className,
}: {
  item: WorkItem;
  typeLookup?: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  /** Short facts under the title. Empty ones are skipped; the state goes first. */
  meta: string[];
  onOpen: (id: number) => void;
  /** Set while selecting: the row becomes a tick box, and `onOpen` ticks it. */
  selected?: boolean;
  /** The type beside the state, instead of as a round icon. */
  plain?: boolean;
  /** Leaves out type and state, where they are shown below the row. */
  bare?: boolean;
  /** Its User Story, where rows of different stories are mixed. */
  story?: { title: string; color?: number } | null;
  /** What others changed since I last opened it. */
  changed?: string;
  className?: string;
}) {
  const id = item.id!;
  const type = fieldString(item, 'System.WorkItemType');
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const remaining = remainingHours(item);
  const state = fieldString(item, 'System.State');
  const facts = meta.filter(Boolean);
  const others = facts.filter((fact) => fact !== state).join(' · ');
  const category = workItemStateCategory(item, stateLookup);
  // Finished work has none left, so a zero says nothing.
  const showHours =
    remaining != null &&
    (remaining > 0 || category === 'proposed' || category === 'inProgress');
  const selecting = selected !== undefined;
  const waiting = useItemWaiting(id);

  return (
    <button
      type="button"
      role={selecting ? 'checkbox' : undefined}
      aria-checked={selected}
      onClick={() => onOpen(id)}
      aria-label={[
        `${selecting ? '' : 'Open '}${type} ${id}: ${title}`,
        ...facts,
        story ? `in ${story.title}` : null,
        remaining == null ? null : `${formatHours(remaining)} hours left`,
        changed,
        waiting,
      ]
        .filter(Boolean)
        .join(', ')}
      className={cn(
        'flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2.5 ps-4 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset',
        selected && 'bg-accent hover:bg-accent',
        className,
      )}
    >
      {selecting ? (
        // Takes the type icon's place, so titles don't move.
        <span aria-hidden className="grid size-10 shrink-0 place-items-center">
          <span
            className={cn(
              'grid size-6 place-items-center rounded-check border-2',
              selected
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-muted-foreground',
            )}
          >
            {selected ? <Check className="size-4" strokeWidth={3.5} /> : null}
          </span>
        </span>
      ) : plain ? null : (
        <TypeChip type={type} typeLookup={typeLookup} />
      )}
      <span className="min-w-0 flex-1">
        <span dir="auto" className="line-clamp-2 text-item break-words">
          {title}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-meta text-muted-foreground empty:hidden">
          {plain && !bare ? (
            <span className="inline-flex items-center gap-1.5">
              <TypeGlyph type={type} typeLookup={typeLookup} />
              {type}
            </span>
          ) : null}
          {facts.includes(state) && !bare ? (
            <StateLabel state={state} category={category} />
          ) : null}
          {others ? <span className="min-w-0 break-words">{others}</span> : null}
          <WaitingMark itemId={id} />
        </span>
        <ChangedMark text={changed} className="mt-1.5" />
        {story ? (
          <span
            data-tone={story.color}
            className="mt-1.5 flex items-center gap-1.5 text-meta text-muted-foreground"
          >
            <StoryMark color={story.color} className="h-4.5 w-4" />
            <span dir="auto" className="min-w-0 truncate">
              {story.title}
            </span>
          </span>
        ) : null}
      </span>
      {!showHours ? null : (
        <span className="shrink-0 text-label text-muted-foreground">
          <span className="text-heading text-foreground tabular-nums">
            {formatHours(remaining)}
          </span>{' '}
          h
        </span>
      )}
    </button>
  );
}
