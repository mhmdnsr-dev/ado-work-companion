'use client';

import { useState } from 'react';
import { CalendarRange } from 'lucide-react';

import {
  buildWeekText,
  hoursByStory,
  shownDays,
  startOfWeek,
  workingDaysFor,
  type WorkItemStateLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { ShareableText } from '@/components/shared/shareable-text';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTeamDays } from '@/features/settings/use-team-days';
import { useWeek, type Week } from '@/features/weekly-summary/use-week';
import { WeekDays } from '@/features/weekly-summary/week-days';
import { WeekStories } from '@/features/weekly-summary/week-stories';
import { ActionSheet } from '@/features/work-items/action-sheet';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { useWorkDayChoices } from '@/hooks';
import { cn } from '@/lib/utils';

const WEEKS = ['This week', 'Last week'];

/** My week: hours by day and by User Story, and a report to copy or share. */
export function WeeklySummarySheet({
  project,
  open,
  stateLookup,
  onClose,
}: {
  project: string;
  /** My open tasks, most important first. */
  open: WorkItem[];
  stateLookup: WorkItemStateLookup;
  onClose: () => void;
}) {
  const [weeksBack, setWeeksBack] = useState(0);
  // Edits by week, so looking at the other week loses nothing.
  const [edits, setEdits] = useState<Record<number, string>>({});
  /** Edits already copied or shared, by week. */
  const [sent, setSent] = useState<Record<number, string>>({});
  const [now] = useState(() => new Date());
  const team = useTeamDays();
  const [choices] = useWorkDayChoices();
  const workingDays = workingDaysFor(team.workingDays, choices);
  const waiting = team.weekLoading && choices.workingDays === null;
  const { query, progress } = useWeek(
    project,
    waiting ? null : startOfWeek(now, workingDays, weeksBack),
  );

  return (
    <ActionSheet
      title="My week"
      subject="Check the text or edit it before you send it."
      onClose={onClose}
      unsaved={Object.entries(edits).some(([week, text]) => text !== sent[Number(week)])}
    >
      <div
        role="group"
        aria-label="Week"
        className="mb-4 flex w-fit flex-wrap rounded-[1.75rem] bg-secondary p-0.5"
      >
        {WEEKS.map((label, index) => (
          <button
            key={label}
            type="button"
            aria-pressed={weeksBack === index}
            onClick={() => setWeeksBack(index)}
            className={cn(
              'h-11 rounded-full px-4 text-label transition-colors focus-visible:rounded-full',
              weeksBack === index && 'bg-story text-story-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {query.isError ? (
        <ErrorState
          title="Could not load your week"
          error={query.error}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          className="bg-muted"
        />
      ) : !query.data ? (
        <Reading progress={progress} />
      ) : query.data.summary.entries.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title={`Nothing recorded ${WEEKS[weeksBack]!.toLowerCase()}`}
          description="Hours, moves, comments and new items of yours show up here."
          action={
            weeksBack === 0 ? (
              <Button
                type="button"
                variant="outline"
                className="h-11"
                onClick={() => setWeeksBack(1)}
              >
                See last week
              </Button>
            ) : null
          }
        />
      ) : (
        <WeekReport
          week={query.data}
          workingDays={workingDays}
          open={weeksBack === 0 ? open : null}
          stateLookup={stateLookup}
          now={now}
          edited={edits[weeksBack]}
          onEdit={(text) => setEdits({ ...edits, [weeksBack]: text })}
          onSent={(text) => setSent({ ...sent, [weeksBack]: text })}
        />
      )}
    </ActionSheet>
  );
}

function Reading({ progress }: { progress: { done: number; total: number } | null }) {
  return (
    <div role="status" className="space-y-4">
      <p className="text-meta text-muted-foreground tabular-nums">
        {progress && progress.total > 0
          ? `Reading ${progress.done} of ${progress.total} items…`
          : 'Looking for what you changed…'}
      </p>
      <Skeleton className="h-28 rounded-lg" />
      <Skeleton className="h-24 rounded-lg" />
      <Skeleton className="h-48 rounded-lg" />
    </div>
  );
}

function WeekReport({
  week: { summary, stories, partial },
  workingDays,
  open,
  stateLookup,
  now,
  edited,
  onEdit,
  onSent,
}: {
  week: Week;
  workingDays: readonly string[];
  open: WorkItem[] | null;
  stateLookup: WorkItemStateLookup;
  now: Date;
  edited: string | undefined;
  onEdit: (text: string) => void;
  onSent: (text: string) => void;
}) {
  const byStory = hoursByStory(summary, stories);
  const text =
    edited ?? buildWeekText({ week: summary, stories: byStory, open, stateLookup });
  return (
    <div className="space-y-5">
      <p className="flex items-baseline gap-2">
        <span className="text-display tabular-nums">{formatHours(summary.hours)}</span>
        <span className="text-muted-foreground">hours logged</span>
      </p>
      <WeekDays days={shownDays(summary, workingDays)} today={now} />
      {byStory.length > 0 ? <WeekStories stories={byStory} /> : null}
      {partial ? (
        <p className="text-meta">
          You changed a lot of items, so only the latest 200 are counted. Some hours may
          be missing.
        </p>
      ) : null}
      <div className="space-y-3">
        <h3 className="text-heading">Report</h3>
        <ShareableText
          name="Week"
          text={text}
          onChange={onEdit}
          onSent={() => onSent(text)}
        />
      </div>
    </div>
  );
}
