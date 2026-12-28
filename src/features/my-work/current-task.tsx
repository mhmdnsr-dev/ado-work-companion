'use client';

import { Square } from 'lucide-react';

import {
  changeSummary,
  fieldNumber,
  remainingHours,
  fieldString,
  formatElapsed,
  workItemPreview,
  workItemStateCategory,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon, CommentIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { SOFT_BUTTON, StartTimerButton } from '@/features/my-work/task-actions';
import type { TaskRowActions } from '@/features/my-work/task-row';
import { WaitingMark } from '@/features/offline/waiting-changes';
import { useElapsed, useTaskTimers } from '@/features/timer/use-task-timers';
import { ChangedMark } from '@/features/work-items/changed-since';
import { HoursMeter } from '@/features/work-items/hours-meter';
import { Nudge } from '@/features/work-items/nudge';
import { StateButton } from '@/features/work-items/state-button';
import { TypeGlyph } from '@/features/work-items/type-chip';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { formatHours, noHoursText } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/** The one task I'm on, large, with its daily actions one tap away. */
export function CurrentTask({
  item,
  typeLookup,
  stateLookup,
  onOpen,
  onComment,
  onChangeState,
  onLogTime,
  changed,
}: {
  item: WorkItem;
  typeLookup: WorkItemTypeLookup;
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
  const preview = workItemPreview(item);
  const news = changeSummary(changed.get(id) ?? []);

  return (
    <article aria-label={title} className="flex flex-col gap-2.5 p-4 pt-3">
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

      {/* Phones keep the room for the next tasks. */}
      {preview ? (
        <p
          dir="auto"
          className="hidden text-meta break-words text-muted-foreground md:line-clamp-3"
        >
          {preview}
        </p>
      ) : null}

      <div className="flex min-h-control flex-wrap items-center gap-2">
        <TypeGlyph type={type} typeLookup={typeLookup} className="size-5.5" />
        <StateButton
          state={state}
          category={category}
          onClick={() => onChangeState(id)}
        />
        {/* Drops to its own line before a long state would be cut. */}
        {logsHours ? (
          <p className="ms-auto shrink-0 text-meta text-muted-foreground">
            {remaining == null ? (
              noHoursText(item)
            ) : (
              <>
                <span className="text-title text-foreground tabular-nums">
                  {formatHours(remaining)}
                </span>{' '}
                h left
              </>
            )}
          </p>
        ) : null}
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
            className="flex-1 gap-1.5 px-2 tabular-nums"
          >
            <Square className="size-4 fill-current" aria-hidden />
            {elapsed}
          </Button>
        ) : logsHours ? (
          <Button
            type="button"
            onClick={() => onLogTime(id)}
            size="md"
            className="flex-1 gap-1.5 px-2 [--icon-cut:var(--primary)]"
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
          className={cn('flex-1 gap-1.5 px-2', SOFT_BUTTON)}
        >
          <CommentIcon className="icon-talk size-5" />
          Comment
        </Button>
        {logsHours && !running ? (
          <StartTimerButton
            timer={timer}
            onStart={() => timers.start(id)}
            className="size-control-md"
          />
        ) : null}
      </div>
    </article>
  );
}
