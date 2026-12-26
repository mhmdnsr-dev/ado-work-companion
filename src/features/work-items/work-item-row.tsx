'use client';

import { Fragment, type CSSProperties } from 'react';

import {
  fieldNumber,
  fieldString,
  workItemStateCategory,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { StateDot } from '@/features/work-items/state-dot';
import { formatHours, workItemTypeVisual } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/** The app's standard row for a work item: what it is, its title, hours left. */
export function WorkItemRow({
  item,
  typeLookup,
  stateLookup,
  meta,
  onOpen,
  className,
}: {
  item: WorkItem;
  typeLookup?: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  /** Short facts under the title. Empty ones are skipped; the state gets its dot. */
  meta: string[];
  onOpen: (id: number) => void;
  className?: string;
}) {
  const id = item.id!;
  const type = fieldString(item, 'System.WorkItemType');
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const remaining = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
  const visual = workItemTypeVisual(type, typeLookup?.get(type.trim().toLowerCase()));
  const TypeIcon = visual.icon;
  const state = fieldString(item, 'System.State');
  const facts = meta.filter(Boolean);

  return (
    <button
      type="button"
      onClick={() => onOpen(id)}
      aria-label={[
        `Open ${type} ${id}: ${title}`,
        ...facts,
        remaining == null ? null : `${formatHours(remaining)} hours left`,
      ]
        .filter(Boolean)
        .join(', ')}
      className={cn(
        'flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2.5 ps-4 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset',
        className,
      )}
    >
      <span
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-full',
          visual.chipClassName ?? 'bg-accent text-action [--icon-cut:var(--accent)]',
        )}
      >
        <TypeIcon
          className={cn('size-5', visual.customColor && 'wit-custom-glyph')}
          style={
            visual.customColor
              ? ({ '--wit-custom': visual.customColor } as CSSProperties)
              : undefined
          }
          aria-hidden
        />
      </span>
      <span className="min-w-0 flex-1">
        <span
          dir="auto"
          className="line-clamp-2 text-[0.9375rem] leading-5 font-semibold break-words"
        >
          {title}
        </span>
        <span className="mt-0.5 block text-[0.8125rem] leading-4.5 break-words text-muted-foreground">
          {facts.map((fact, index) => (
            <Fragment key={index}>
              {index > 0 ? ' · ' : null}
              {fact === state ? (
                <StateDot
                  category={workItemStateCategory(item, stateLookup)}
                  className="me-1.5"
                />
              ) : null}
              {fact}
            </Fragment>
          ))}
        </span>
      </span>
      {remaining == null ? null : (
        <span className="shrink-0 text-[0.8125rem] font-semibold text-muted-foreground">
          <span className="text-lg font-bold text-foreground tabular-nums">
            {formatHours(remaining)}
          </span>{' '}
          h
        </span>
      )}
    </button>
  );
}
