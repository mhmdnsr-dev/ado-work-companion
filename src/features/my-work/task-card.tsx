'use client';

import { Ellipsis, Play, Square, Timer } from 'lucide-react';

import {
  changeSummary,
  fieldNumber,
  fieldString,
  formatElapsed,
  remainingHours,
  workItemStateCategory,
  type HistoryEntry,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon, CommentIcon, FollowIcon, MoveIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { HoursRing } from '@/features/my-work/hours-ring';
import { useItemWaiting } from '@/features/offline/use-offline-queue';
import { WaitingMark } from '@/features/offline/waiting-changes';
import { useElapsed, useTaskTimers } from '@/features/timer/use-task-timers';
import { ChangedMark } from '@/features/work-items/changed-since';
import { Nudge } from '@/features/work-items/nudge';
import { StateButton } from '@/features/work-items/state-button';
import { SwipeRow, type SwipeAction } from '@/features/work-items/swipe-row';
import { TypeGlyph } from '@/features/work-items/type-chip';
import { useFollow } from '@/features/work-items/use-follow';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { WorkItemRow } from '@/features/work-items/work-item-row';
import { formatHours, noHoursText } from '@/features/work-items/work-item-visuals';
import type { Selection } from '@/hooks';
import { cn } from '@/lib/utils';

type MenuAction = SwipeAction & { color: string };

export interface TaskActions {
  onOpen: (id: number) => void;
  onComment: (id: number) => void;
  onChangeState: (id: number) => void;
  onLogTime: (id: number) => void;
  selection: Selection;
  /** What others changed since I last opened each task. */
  changed: ReadonlyMap<number, HistoryEntry[]>;
}

const CARD = 'overflow-hidden rounded-lg bg-card [--icon-cut:var(--card)]';

/**
 * One of my tasks. Every task has the same card, whatever its state: tap the
 * name to open it, or act from the row of buttons, the menu, or a swipe.
 */
export function TaskCard({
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
} & TaskActions) {
  const id = item.id!;
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const type = fieldString(item, 'System.WorkItemType');
  const state = fieldString(item, 'System.State');
  const category = workItemStateCategory(item, stateLookup);
  const comments = fieldNumber(item, 'System.CommentCount') ?? 0;
  const left = remainingHours(item);
  const logsHours = hasHourFields(item);
  const news = changeSummary(changed.get(id) ?? []);
  const waiting = useItemWaiting(id);

  const timers = useTaskTimers();
  const timer = timers.timerOf(id);
  const running = timer != null && timer.startedAt !== null;
  const elapsed = formatElapsed(useElapsed(timer));
  // The hours are filled in there, to check and log.
  const stopTimer = () => {
    if (timers.stop(id)) onLogTime(id);
  };

  const move: MenuAction = {
    label: 'Move to',
    icon: MoveIcon,
    color: 'text-action',
    run: () => onChangeState(id),
  };
  const log: MenuAction = {
    label: 'Log time',
    icon: ClockIcon,
    color: 'icon-time',
    run: () => onLogTime(id),
  };
  const comment: MenuAction = {
    label: 'Comment',
    icon: CommentIcon,
    color: 'icon-talk',
    run: () => onComment(id),
  };
  const { following, saving, followFromMenu } = useFollow(id);
  const follow: MenuAction = {
    label: following ? 'Stop following' : 'Follow',
    icon: FollowIcon,
    color: 'icon-watch',
    run: () => {
      if (!saving) followFromMenu(!following);
    },
  };
  const time: MenuAction = {
    label: running ? 'Stop timer' : timer ? 'Continue timer' : 'Start timer',
    icon: running ? Square : Play,
    color: 'icon-time fill-current',
    run: running ? stopTimer : () => timers.start(id),
  };

  if (selection.active)
    return (
      <div className={cn('flex', CARD)}>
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

  const hoursLeft = left == null ? null : `${formatHours(left)} h left`;
  // An estimate is worth reading; that there is none, the clock already says.
  const planned = logsHours && left == null ? noHoursText(item) : '';
  const facts = [
    running && hoursLeft,
    planned === 'No estimate' ? '' : planned,
    sprint,
  ].filter(Boolean);

  return (
    <article aria-label={title} className={CARD}>
      <SwipeRow toRight={move} toLeft={logsHours ? log : comment}>
        <button
          type="button"
          onClick={() => onOpen(id)}
          aria-label={[
            `Open ${type} ${id}: ${title}`,
            state,
            sprint,
            left == null ? null : `${formatHours(left)} hours left`,
            news,
            waiting,
          ]
            .filter(Boolean)
            .join(', ')}
          className="flex min-h-control w-full items-start gap-2 px-3.5 pt-2.5 pb-1.5 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-lg focus-visible:ring-offset-0 focus-visible:ring-inset"
        >
          <TypeGlyph type={type} typeLookup={typeLookup} className="mt-0.5 size-5" />
          <span className="min-w-0 flex-1 space-y-0.5">
            <span dir="auto" className="line-clamp-3 text-item break-words">
              {title}
            </span>
            {timer || facts.length > 0 ? (
              <span className="flex flex-wrap items-center gap-x-3 text-meta text-muted-foreground">
                {timer ? (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Timer
                      className={cn('size-4 shrink-0', running && 'text-action')}
                      aria-hidden
                    />
                    {running ? (
                      <span className="font-semibold text-action">{elapsed}</span>
                    ) : (
                      `${elapsed} not logged yet`
                    )}
                  </span>
                ) : null}
                {facts.length > 0 ? (
                  <span className="min-w-0 break-words">{facts.join(' · ')}</span>
                ) : null}
              </span>
            ) : null}
            <WaitingMark itemId={id} />
            <ChangedMark text={news} />
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-1 ps-2.5 pe-1 pb-2">
          <StateButton
            state={state}
            category={category}
            onClick={() => onChangeState(id)}
          />
          <div className="ms-auto flex shrink-0 items-center gap-1">
            {running ? (
              <Button
                type="button"
                size="icon"
                aria-label={`Stop timer, ${elapsed}`}
                title="Stop timer"
                onClick={stopTimer}
              >
                <Square className="size-4 fill-current" aria-hidden />
              </Button>
            ) : logsHours ? (
              <HoursRing item={item} onLogTime={() => onLogTime(id)} />
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Comment on this item. ${comments} comment${comments === 1 ? '' : 's'}`}
              title="Comment"
              onClick={() => onComment(id)}
              className="bg-accent [--icon-cut:var(--accent)] hover:bg-accent/80"
            >
              <CommentIcon className="icon-talk size-5.5" />
            </Button>
            {/* Not modal: its items open sheets, which a closing modal menu would hide. */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Actions for ${title}`}
                  className="-ms-1.5 grid size-control shrink-0 place-items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:rounded-full focus-visible:ring-offset-0 focus-visible:ring-inset"
                >
                  <Ellipsis className="size-5" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="min-w-48"
                // A message's Undo gives the focus back to the page just as this
                // opens, which would close it. A tap outside still does.
                onFocusOutside={(event) => event.preventDefault()}
              >
                {(logsHours
                  ? [log, time, move, comment, follow]
                  : [move, comment, follow]
                ).map(({ label, icon: Icon, color, run }) => (
                  <DropdownMenuItem
                    key={label}
                    className="min-h-control-md gap-3 px-3 text-item [--icon-cut:var(--popover)] focus:[--icon-cut:var(--accent)]"
                    onSelect={run}
                  >
                    <Icon className={cn('size-5', color)} />
                    {label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </SwipeRow>
      {category === 'proposed' ? null : (
        <Nudge
          item={item}
          stateLookup={stateLookup}
          onMove={() => onChangeState(id)}
          onLogTime={() => onLogTime(id)}
          onComment={() => onComment(id)}
          className="mx-2.5 mb-2.5"
        />
      )}
    </article>
  );
}
