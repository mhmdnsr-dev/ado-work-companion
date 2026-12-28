'use client';

import {
  fieldNumber,
  fieldString,
  workItemStateCategory,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon, CommentIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { SOFT_BUTTON, StartTimerButton } from '@/features/my-work/task-actions';
import { TaskRow, type TaskRowActions } from '@/features/my-work/task-row';
import { useTaskTimers } from '@/features/timer/use-task-timers';
import { StateButton } from '@/features/work-items/state-button';
import { TypeGlyph } from '@/features/work-items/type-chip';
import { hasHourFields } from '@/features/work-items/use-work-item-update';

/** Another task in progress: a row, with the same actions still one tap away. */
export function BusyTask({
  item,
  typeLookup,
  stateLookup,
  ...actions
}: {
  item: WorkItem;
  typeLookup: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
} & TaskRowActions) {
  const id = item.id!;
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const comments = fieldNumber(item, 'System.CommentCount') ?? 0;
  const timers = useTaskTimers();
  const logsHours = hasHourFields(item);

  return (
    <article aria-label={title}>
      <TaskRow
        item={item}
        typeLookup={typeLookup}
        stateLookup={stateLookup}
        sprint=""
        bare
        {...actions}
      />
      <div className="flex flex-wrap items-center gap-2 ps-4 pe-2.5 pb-2.5">
        <TypeGlyph
          type={fieldString(item, 'System.WorkItemType')}
          typeLookup={typeLookup}
          className="size-5"
        />
        <StateButton
          state={fieldString(item, 'System.State')}
          category={workItemStateCategory(item, stateLookup)}
          onClick={() => actions.onChangeState(id)}
        />
        <div className="ms-auto flex shrink-0 gap-1">
          {logsHours ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Log time"
              title="Log time"
              onClick={() => actions.onLogTime(id)}
              className={SOFT_BUTTON}
            >
              <ClockIcon className="icon-time size-5.5" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Comment on this item. ${comments} comment${comments === 1 ? '' : 's'}`}
            title="Comment"
            onClick={() => actions.onComment(id)}
            className={SOFT_BUTTON}
          >
            <CommentIcon className="icon-talk size-5.5" />
          </Button>
          {logsHours ? (
            <StartTimerButton
              timer={timers.timerOf(id)}
              onStart={() => timers.start(id)}
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
