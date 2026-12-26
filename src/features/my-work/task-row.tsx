'use client';

import { Ellipsis } from 'lucide-react';

import {
  fieldNumber,
  fieldString,
  iterationLabel,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon, CommentIcon, MoveIcon } from '@/components/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SwipeRow, type SwipeAction } from '@/features/my-work/swipe-row';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { formatHours, workItemTypeVisual } from '@/features/work-items/work-item-visuals';

export interface TaskRowActions {
  onOpen: (id: number) => void;
  onComment: (id: number) => void;
  onChangeState: (id: number) => void;
  onLogTime: (id: number) => void;
}

/**
 * One of my tasks. Tap to open it; its menu, or a swipe on touch screens,
 * changes state, logs time, or comments without leaving the list.
 */
export function TaskRow({
  item,
  typeLookup,
  showSprint,
  onOpen,
  onComment,
  onChangeState,
  onLogTime,
}: {
  item: WorkItem;
  typeLookup: WorkItemTypeLookup;
  /** Names the item's sprint, for lists that mix several. */
  showSprint: boolean;
} & TaskRowActions) {
  const id = item.id!;
  const type = fieldString(item, 'System.WorkItemType');
  const TypeIcon = workItemTypeVisual(
    type,
    typeLookup.get(type.trim().toLowerCase()),
  ).icon;
  const remaining = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const state = fieldString(item, 'System.State');
  const sprint = showSprint ? iterationLabel(item) : '';

  const move: SwipeAction = {
    label: 'Move to',
    icon: MoveIcon,
    run: () => onChangeState(id),
  };
  const log: SwipeAction = {
    label: 'Log time',
    icon: ClockIcon,
    run: () => onLogTime(id),
  };
  const comment: SwipeAction = {
    label: 'Comment',
    icon: CommentIcon,
    run: () => onComment(id),
  };
  const logsHours = hasHourFields(item);

  return (
    <SwipeRow toRight={move} toLeft={logsHours ? log : comment}>
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => onOpen(id)}
          aria-label={[
            `Open ${type} ${id}: ${title}`,
            state,
            sprint,
            remaining == null ? null : `${formatHours(remaining)} hours left`,
          ]
            .filter(Boolean)
            .join(', ')}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2.5 ps-4 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-action [--icon-cut:var(--accent)]">
            <TypeIcon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span
              dir="auto"
              className="line-clamp-2 text-[0.9375rem] leading-5 font-semibold break-words"
            >
              {title}
            </span>
            <span className="mt-0.5 block text-[0.8125rem] leading-4.5 text-muted-foreground">
              {[state, sprint].filter(Boolean).join(' · ')}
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
        {/* Not modal: its items open sheets, which a closing modal menu would hide. */}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${title}`}
              className="grid h-14 w-11 shrink-0 place-items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
            >
              <Ellipsis className="size-5" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {(logsHours ? [log, move, comment] : [move, comment]).map(
              ({ label, icon: Icon, run }) => (
                <DropdownMenuItem
                  key={label}
                  className="min-h-12 gap-3 px-3 text-base font-semibold [--icon-cut:var(--popover)] focus:[--icon-cut:var(--accent)]"
                  onSelect={run}
                >
                  <Icon className="size-5 text-action" />
                  {label}
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </SwipeRow>
  );
}
