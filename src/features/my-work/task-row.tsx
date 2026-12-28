'use client';

import { Ellipsis, Timer } from 'lucide-react';

import {
  changeSummary,
  fieldString,
  type HistoryEntry,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon, CommentIcon, FollowIcon, MoveIcon } from '@/components/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTaskTimers } from '@/features/timer/use-task-timers';
import { SwipeRow, type SwipeAction } from '@/features/work-items/swipe-row';
import { useFollow } from '@/features/work-items/use-follow';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { WorkItemRow } from '@/features/work-items/work-item-row';
import type { Selection } from '@/hooks';

export interface TaskRowActions {
  onOpen: (id: number) => void;
  onComment: (id: number) => void;
  onChangeState: (id: number) => void;
  onLogTime: (id: number) => void;
  selection: Selection;
  /** What others changed since I last opened each task. */
  changed: ReadonlyMap<number, HistoryEntry[]>;
}

/**
 * One of my tasks. Tap to open it; its menu, or a swipe on touch screens,
 * changes state, logs time, or comments without leaving the list.
 */
export function TaskRow({
  item,
  typeLookup,
  stateLookup,
  sprint,
  onOpen,
  onComment,
  onChangeState,
  onLogTime,
  selection,
  changed,
}: {
  item: WorkItem;
  typeLookup: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  /** The item's sprint, where it isn't obvious. Empty to leave it out. */
  sprint: string;
} & TaskRowActions) {
  const id = item.id!;
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const state = fieldString(item, 'System.State');

  const news = changeSummary(changed.get(id) ?? []);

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
  const { following, saving, followFromMenu } = useFollow(id);
  const follow: SwipeAction = {
    label: following ? 'Stop following' : 'Follow',
    icon: FollowIcon,
    run: () => {
      if (!saving) followFromMenu(!following);
    },
  };
  const timers = useTaskTimers();
  const running = (timers.timerOf(id)?.startedAt ?? null) !== null;
  const time: SwipeAction = {
    label: running ? 'Stop timer' : 'Start timer',
    icon: Timer,
    run: () => {
      if (!running) return timers.start(id);
      if (timers.stop(id)) onLogTime(id);
    },
  };
  const logsHours = hasHourFields(item);

  if (selection.active)
    return (
      <div className="flex">
        <WorkItemRow
          item={item}
          typeLookup={typeLookup}
          stateLookup={stateLookup}
          meta={[state, sprint]}
          changed={news}
          plain
          onOpen={selection.toggle}
          selected={selection.ids.has(id)}
          className="pe-4"
        />
      </div>
    );

  return (
    <SwipeRow toRight={move} toLeft={logsHours ? log : comment}>
      <div className="flex items-center">
        <WorkItemRow
          item={item}
          typeLookup={typeLookup}
          stateLookup={stateLookup}
          meta={[state, sprint]}
          changed={news}
          plain
          onOpen={onOpen}
        />
        {/* Not modal: its items open sheets, which a closing modal menu would hide. */}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${title}`}
              className="grid h-14 w-control shrink-0 place-items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
            >
              <Ellipsis className="size-5" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {(logsHours
              ? [log, time, move, comment, follow]
              : [move, comment, follow]
            ).map(({ label, icon: Icon, run }) => (
              <DropdownMenuItem
                key={label}
                className="min-h-control-md gap-3 px-3 text-item [--icon-cut:var(--popover)] focus:[--icon-cut:var(--accent)]"
                onSelect={run}
              >
                <Icon className="size-5 text-action" />
                {label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </SwipeRow>
  );
}
