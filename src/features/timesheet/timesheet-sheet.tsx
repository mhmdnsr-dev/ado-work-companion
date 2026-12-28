'use client';

import { useState } from 'react';
import { Loader2, Minus, Plus, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';

import {
  MAX_LOG_HOURS,
  buildUndoLogPatches,
  remainingHours,
  fieldString,
  parseHoursInput,
  planLogWork,
  type TaskTimer,
  timesheetTotal,
  type SaveAttempt,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { StandupIcon, WeekIcon } from '@/components/icons';
import { useConnection } from '@/components/providers';
import { useItemChanges } from '@/features/work-items/use-item-changes';
import type { SavedItem } from '@/features/work-items/item-changes';
import { ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  gotNoAnswer,
  saveAttempt,
  useOfflineQueue,
} from '@/features/offline/use-offline-queue';
import { hoursSourceText, useHoursPerDay } from '@/features/timesheet/use-hours-per-day';
import type { useTimesheet } from '@/features/timesheet/use-timesheet';
import { ActionSheet } from '@/features/work-items/action-sheet';
import { TypeGlyph } from '@/features/work-items/type-chip';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { toastWhile } from '@/lib/toast-while';
import { useTaskTimers } from '@/features/timer/use-task-timers';
import { formatHours, noHoursText } from '@/features/work-items/work-item-visuals';

const STEP = 0.5;

interface Logged {
  before: WorkItem;
  after: WorkItem;
  hours: number;
  /** The timer these hours replace, for Undo. */
  timer: TaskTimer | null;
}

/** Today's hours, and one place to log the rest of the day on several tasks. */
export function TimesheetSheet({
  timesheet,
  tasks,
  moreTasks,
  project,
  onOpenItem,
  onStandup,
  onWeek,
  onClose,
}: {
  timesheet: ReturnType<typeof useTimesheet>;
  /** Likely tasks to log on: started, or next in this sprint. */
  tasks: WorkItem[];
  /** The rest of my open tasks, behind a button. */
  moreTasks: WorkItem[];
  project: string;
  onOpenItem: (id: number) => void;
  onStandup: () => void;
  onWeek: () => void;
  onClose: () => void;
}) {
  const { api, settings } = useConnection();
  const { typeLookup } = useProjectOptions({
    organization: settings.organization,
    project,
    loadPeople: false,
  });
  const queue = useOfflineQueue();
  const changes = useItemChanges(project);
  const timers = useTaskTimers();
  const { hours: target, source, loading: targetLoading } = useHoursPerDay();
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [showMore, setShowMore] = useState(tasks.length === 0);

  const entries = timesheet.data ?? [];
  const total = timesheetTotal(entries);
  const listed = showMore ? [...tasks, ...moreTasks] : tasks;
  const inputs = listed.map((item) => ({
    item,
    input: parseHoursInput(drafts[item.id!] ?? ''),
  }));
  const ready = inputs.flatMap(({ item, input }) =>
    input.kind === 'valid' ? [{ item, hours: input.hours }] : [],
  );
  const invalid = inputs.some(({ input }) => input.kind === 'invalid');
  const adding = timesheetTotal(ready);

  function setDraft(id: number, value: string) {
    setDrafts((current) => ({ ...current, [id]: value }));
    setErrors((current) => {
      const rest = { ...current };
      delete rest[id];
      return rest;
    });
  }

  async function save() {
    if (!api || saving || ready.length === 0 || invalid) return;
    setSaving(true);
    const saved: Logged[] = [];
    const failed: Record<number, string> = {};
    let waiting = 0;
    // One at a time, so a failure is easy to tie to its task.
    for (const { item, hours } of ready) {
      const { operations } = planLogWork(item, hours);
      const sendLater = async (attempts: SaveAttempt[]) => {
        const added = await queue.add({
          kind: 'hours',
          project,
          itemId: item.id!,
          itemTitle: fieldString(item, 'System.Title'),
          hours,
          attempts,
        });
        if (added != null) {
          waiting += hours;
          timers.takeStopped(item.id!);
        }
        return added != null;
      };
      try {
        if (queue.mustQueue(item.id!) && (await sendLater([]))) continue;
        const result = await api.updateWorkItemFrom({ base: item, project, operations });
        saved.push({
          before: item,
          after: result.data,
          hours,
          timer: timers.takeStopped(item.id!),
        });
      } catch (error) {
        if (
          queue.canQueue &&
          gotNoAnswer(error) &&
          (await sendLater([saveAttempt(item, operations)]))
        )
          continue;
        failed[item.id!] =
          error instanceof Error ? error.message : 'Could not log time here.';
      }
    }
    changes.saved('hours', saved);
    // Only what failed stays filled in, ready to try again.
    setDrafts((current) =>
      Object.fromEntries(Object.entries(current).filter(([id]) => Number(id) in failed)),
    );
    setErrors(failed);
    setSaving(false);

    const failures = Object.keys(failed).length;
    if (saved.length > 0) {
      toast.success(
        `Logged ${formatHours(timesheetTotal(saved.map(({ after, hours }) => ({ item: after, hours }))))}h on ${saved.length} task${saved.length === 1 ? '' : 's'}`,
        {
          action: {
            label: 'Undo',
            onClick: () => void toastWhile('Undoing…', undo(saved)),
          },
        },
      );
    }
    if (waiting > 0)
      toast(`${formatHours(waiting)}h waiting to be sent`, {
        description: 'They go out when there is a connection and the app is open.',
      });
    if (failures > 0)
      toast.error(
        `${failures} task${failures === 1 ? ' was' : 's were'} not saved. Your hours are still filled in.`,
      );
  }

  async function undo(saved: Logged[]) {
    if (!api) return;
    const undone: SavedItem[] = [];
    for (const { before, after, timer } of saved) {
      await api
        .updateWorkItemFrom({
          base: after,
          project,
          operations: buildUndoLogPatches(before, after),
        })
        .then(
          ({ data }) => {
            undone.push({ before: after, after: data });
            if (timer) timers.restore(timer);
          },
          () => undefined,
        );
    }
    changes.saved('hours', undone);
    const failures = saved.length - undone.length;
    if (failures > 0)
      toast.error(
        `Could not undo ${failures} task${failures === 1 ? '' : 's'}. Check the hours there.`,
      );
    else toast.success('Logged hours removed');
  }

  return (
    <ActionSheet
      title="Today"
      subject={new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(
        new Date(),
      )}
      onClose={onClose}
      unsaved={!saving && Object.values(drafts).some((draft) => draft.trim())}
    >
      <form
        aria-label="Timesheet"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        {timesheet.isError ? (
          <ErrorState
            title="Could not load today’s hours"
            error={timesheet.error}
            onRetry={() => void timesheet.refetch()}
            retrying={timesheet.isFetching}
          />
        ) : !timesheet.data || targetLoading ? (
          <div role="status" className="space-y-3">
            <span className="sr-only">Loading today’s hours…</span>
            <Skeleton className="h-control-md w-40 rounded-lg" />
            <Skeleton className="h-3 rounded-full" />
          </div>
        ) : (
          <section aria-label="Logged today" className="space-y-3">
            <p className="flex items-baseline gap-2">
              <span className="text-display tabular-nums">{formatHours(total)}</span>
              <span className="text-muted-foreground">
                of {formatHours(target)} hours
                {total < target
                  ? `, ${formatHours(target - total)} to go`
                  : total > target
                    ? `, ${formatHours(total - target)} over`
                    : ', done'}
              </span>
            </p>
            {/* One block per task; what you're adding shows lighter. */}
            <div
              aria-hidden
              className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-track"
            >
              {entries.map(({ item, hours }) => (
                <span
                  key={item.id}
                  className="bg-hours"
                  style={{
                    width: `${(100 * hours) / Math.max(target, total + adding)}%`,
                  }}
                />
              ))}
              {adding > 0 ? (
                <span
                  className="bg-hours/50"
                  style={{
                    width: `${(100 * adding) / Math.max(target, total + adding)}%`,
                  }}
                />
              ) : null}
            </div>
            {entries.length > 0 ? (
              <ul>
                {entries.map(({ item, hours }) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onOpenItem(item.id!)}
                      aria-label={`Open ${fieldString(item, 'System.Title')}, ${formatHours(hours)} hours today`}
                      className="flex min-h-control w-full items-center gap-3 text-left text-body"
                    >
                      <TypeGlyph
                        type={fieldString(item, 'System.WorkItemType')}
                        typeLookup={typeLookup}
                      />
                      <span dir="auto" className="min-w-0 flex-1 truncate">
                        {fieldString(item, 'System.Title')}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatHours(hours)} h
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-meta text-muted-foreground">Nothing logged yet today.</p>
            )}
            {source.kind === 'sprint' ? (
              <p className="text-meta text-muted-foreground">
                {formatHours(target)} hours a day, {hoursSourceText(source)}.
              </p>
            ) : null}
          </section>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="flex-1" onClick={onStandup}>
            <StandupIcon className="icon-talk size-5" />
            Standup
          </Button>
          <Button type="button" variant="outline" className="flex-1" onClick={onWeek}>
            <WeekIcon className="icon-time size-5" />
            My week
          </Button>
        </div>

        <h3 className="mt-5 mb-1 text-heading">Log time</h3>
        {listed.length === 0 && moreTasks.length === 0 ? (
          <p className="pb-4 text-meta text-muted-foreground">
            You have no open tasks to log time on.
          </p>
        ) : null}
        <ul className="divide-y divide-border">
          {inputs.map(({ item, input }) => (
            <TaskHours
              key={item.id}
              typeLookup={typeLookup}
              item={item}
              draft={drafts[item.id!] ?? ''}
              hours={input.kind === 'valid' ? input.hours : 0}
              error={input.kind === 'invalid' ? input.message : errors[item.id!]}
              disabled={saving}
              onChange={(value) => setDraft(item.id!, value)}
            />
          ))}
        </ul>
        {!showMore && moreTasks.length > 0 ? (
          <button
            type="button"
            onClick={() => setShowMore(true)}
            className="min-h-control text-label text-action"
          >
            Show {moreTasks.length} from other sprints
          </button>
        ) : null}

        <div className="sticky bottom-0 -mx-panel mt-2 bg-card px-panel pt-3 pb-1">
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={saving || invalid || ready.length === 0}
          >
            {saving ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
            {ready.length === 0
              ? 'Log time'
              : `Log ${formatHours(adding)} hour${adding === 1 ? '' : 's'} on ${ready.length} task${ready.length === 1 ? '' : 's'}`}
          </Button>
        </div>
      </form>
    </ActionSheet>
  );
}

function TaskHours({
  item,
  draft,
  hours,
  error,
  disabled,
  typeLookup,
  onChange,
}: {
  item: WorkItem;
  typeLookup?: WorkItemTypeLookup;
  draft: string;
  hours: number;
  error?: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const left = remainingHours(item);
  const over = hours > 0 ? planLogWork(item, hours).over : 0;
  const errorId = `timesheet-error-${item.id}`;
  const step = (delta: number) => {
    const next = Math.min(MAX_LOG_HOURS, Math.max(0, hours + delta));
    onChange(next === 0 ? '' : formatHours(next));
  };
  const stepClass = 'bg-accent text-action hover:bg-accent/80';

  return (
    <li className="py-3">
      <div className="flex gap-2">
        <TypeGlyph
          type={fieldString(item, 'System.WorkItemType')}
          typeLookup={typeLookup}
          className="mt-0.5"
        />
        <p dir="auto" className="line-clamp-2 min-w-0 text-item break-words">
          {title}
        </p>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-3">
        <p className="min-w-0 text-meta text-muted-foreground">
          {over > 0 ? (
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <TriangleAlert className="size-4 shrink-0 text-warning" aria-hidden />
              {formatHours(over)} h over
            </span>
          ) : left == null ? (
            noHoursText(item)
          ) : hours > 0 ? (
            `${formatHours(left)} → ${formatHours(Math.max(0, left - hours))} h left`
          ) : (
            `${formatHours(left)} h left`
          )}
        </p>
        <div role="group" aria-label={title} className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={stepClass}
            aria-label="Half an hour less"
            disabled={disabled || hours === 0}
            onClick={() => step(-STEP)}
          >
            <Minus className="size-5" strokeWidth={2.5} />
          </Button>
          <input
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            aria-label={`Hours on ${title}`}
            aria-invalid={error !== undefined}
            aria-describedby={error ? errorId : undefined}
            disabled={disabled}
            value={draft}
            onChange={(event) => onChange(event.target.value)}
            onFocus={(event) => event.target.select()}
            className="h-control w-14 rounded-lg border-2 border-input bg-card text-center text-heading tabular-nums outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring aria-invalid:text-destructive"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={stepClass}
            aria-label="Half an hour more"
            disabled={disabled}
            onClick={() => step(STEP)}
          >
            <Plus className="size-5" strokeWidth={2.5} />
          </Button>
        </div>
      </div>
      {error ? (
        <p id={errorId} className="mt-1 text-label text-destructive">
          {error}
        </p>
      ) : null}
    </li>
  );
}
