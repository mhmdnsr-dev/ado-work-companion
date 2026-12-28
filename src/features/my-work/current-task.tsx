'use client';

import { ChevronDown, Play, Square } from 'lucide-react';

import {
  changeSummary,
  fieldNumber,
  remainingHours,
  fieldString,
  formatElapsed,
  workItemStateCategory,
  type WorkItemStateLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon, CommentIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import type { TaskRowActions } from '@/features/my-work/task-row';
import { WaitingMark } from '@/features/offline/waiting-changes';
import { useElapsed, useTaskTimers } from '@/features/timer/use-task-timers';
import { ChangedMark } from '@/features/work-items/changed-since';
import { HoursMeter } from '@/features/work-items/hours-meter';
import { Nudge } from '@/features/work-items/nudge';
import { StateDot } from '@/features/work-items/state-dot';
import { STATE_TINT_CLASS } from '@/features/work-items/state-label';
import { TypeGlyph } from '@/features/work-items/type-chip';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { formatHours, noHoursText } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/** The task in progress in a story, with its daily actions one tap away. */
export function CurrentTask({
  item,
  stateLookup,
  onOpen,
  onComment,
  onChangeState,
  onLogTime,
  changed,
}: {
  item: WorkItem;
  stateLookup?: WorkItemStateLookup;
} & Omit<TaskRowActions, 'selection'>) {
  const id = item.id!;
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const type = fieldString(item, 'System.WorkItemType');
  const state = fieldString(item, 'System.State');
  const category = workItemStateCategory(item, stateLookup);
  const remaining = remainingHours(item);
  const comments = fieldNumber(item, 'System.CommentCount') ?? 0;
  const logsHours = hasHourFields(item);
  const timers = useTaskTimers();
  const timer = timers.timerOf(id);
  const running = timer != null && timer.startedAt !== null;
  const elapsed = formatElapsed(useElapsed(timer));
  const news = changeSummary(changed.get(id) ?? []);

  return (
    <article aria-label={title} className="flex flex-col gap-3 p-4 pt-3">
      <button
        type="button"
        onClick={() => onOpen(id)}
        aria-label={[`Open ${type} ${id}: ${title}`, news].filter(Boolean).join(', ')}
        className="flex min-h-control flex-col justify-center gap-1.5 text-left"
      >
        <span dir="auto" className="line-clamp-3 text-heading break-words">
          {title}
        </span>
        <ChangedMark text={news} />
      </button>

      <div className="flex min-h-control flex-wrap items-center gap-2">
        <TypeGlyph type={type} />
        <button
          type="button"
          onClick={() => onChangeState(id)}
          aria-label={`State: ${state}. Change`}
          className={cn(
            'flex h-control min-w-0 items-center gap-2 rounded-full ps-4 pe-3 text-label focus-visible:rounded-full',
            STATE_TINT_CLASS[category],
          )}
        >
          <StateDot category={category} className="size-2" />
          <span className="truncate">{state}</span>
          <ChevronDown className="size-4 shrink-0" strokeWidth={2.5} aria-hidden />
        </button>
        {/* Drops to its own line before a long state would be cut. */}
        {!logsHours ? null : (
          <div className="ms-auto flex shrink-0 items-center gap-2">
            <p className="shrink-0 text-meta text-muted-foreground">
              {remaining == null ? (
                noHoursText(item)
              ) : (
                <>
                  <span className="text-heading text-foreground tabular-nums">
                    {formatHours(remaining)}
                  </span>{' '}
                  h left
                </>
              )}
            </p>
            {!running ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => timers.start(id)}
                aria-label={timer ? 'Continue timer' : 'Start timer'}
                className="bg-accent text-action hover:bg-accent/80 hover:text-action"
              >
                <Play className="size-4 fill-current" aria-hidden />
              </Button>
            ) : null}
          </div>
        )}
      </div>

      <WaitingMark itemId={id} />

      {logsHours ? <HoursMeter item={item} /> : null}

      <Nudge
        item={item}
        stateLookup={stateLookup}
        onMove={() => onChangeState(id)}
        onLogTime={() => onLogTime(id)}
        onComment={() => onComment(id)}
      />

      <div className="flex flex-wrap gap-2">
        {running ? (
          <Button
            type="button"
            aria-label={`Stop timer, ${elapsed}`}
            onClick={() => {
              // The hours are filled in there, to check and log.
              if (timers.stop(id)) onLogTime(id);
            }}
            size="md"
            className="flex-1 px-3 tabular-nums"
          >
            <Square className="size-4 fill-current" aria-hidden />
            {elapsed}
          </Button>
        ) : logsHours ? (
          <Button
            type="button"
            onClick={() => onLogTime(id)}
            size="md"
            className="flex-1 px-3 [--icon-cut:var(--primary)]"
          >
            <ClockIcon className="size-5" />
            Log time
          </Button>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          onClick={() => onComment(id)}
          aria-label={`Comment on this item. ${comments} comment${comments === 1 ? '' : 's'}`}
          size="md"
          className="flex-1 bg-accent px-3 text-action [--icon-cut:var(--accent)] hover:bg-accent/80 hover:text-action"
        >
          <CommentIcon className="size-5" />
          Comment
        </Button>
      </div>
    </article>
  );
}
