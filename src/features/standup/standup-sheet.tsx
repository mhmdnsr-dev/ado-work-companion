'use client';

import { useState, useLayoutEffect } from 'react';

import { buildStandupText, isTaggedBlocked, type StandupDay } from '@core/domain';
import type { WorkItem } from '@core/types';
import { ShareableText } from '@/components/shared/shareable-text';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { TodayPicker } from '@/features/standup/today-picker';
import { useLastActiveDay } from '@/features/standup/use-standup';
import { ActionSheet } from '@/features/work-items/action-sheet';

/** The daily standup as text: last active day, today, and what's blocked. */
export function StandupSheet({
  project,
  started,
  upNext,
  open,
  onClose,
}: {
  project: string;
  /** Tasks in progress: today's plan, unless there are none. */
  started: WorkItem[];
  /** Tasks not started yet, most important first. */
  upNext: WorkItem[];
  /** All my open tasks. */
  open: WorkItem[];
  onClose: () => void;
}) {
  const lastDay = useLastActiveDay(project);
  const [unsaved, setUnsaved] = useState(false);
  return (
    <ActionSheet
      title="Standup"
      subject="Choose today’s tasks or edit the text before you send it."
      onClose={onClose}
      unsaved={unsaved}
    >
      {lastDay.isError ? (
        <ErrorState
          title="Could not load your last day"
          error={lastDay.error}
          onRetry={() => void lastDay.refetch()}
          retrying={lastDay.isFetching}
        />
      ) : lastDay.data === undefined ? (
        <div role="status" className="space-y-3">
          <span className="sr-only">Reading your last day…</span>
          <Skeleton className="h-64 rounded-lg" />
          <Skeleton className="h-control-lg rounded-full" />
        </div>
      ) : (
        <StandupText
          last={lastDay.data}
          started={started}
          upNext={upNext}
          open={open}
          onUnsaved={setUnsaved}
        />
      )}
    </ActionSheet>
  );
}

function StandupText({
  last,
  started,
  upNext,
  open,
  onUnsaved,
}: {
  last: StandupDay | null;
  started: WorkItem[];
  upNext: WorkItem[];
  open: WorkItem[];
  onUnsaved: (unsaved: boolean) => void;
}) {
  // Made once: a refresh in the background must not undo someone's edits.
  const [text, setText] = useState(() =>
    buildStandupText({
      last,
      today: started.length > 0 ? started : upNext.slice(0, 3),
      open,
      now: new Date(),
    }),
  );
  /** As it was made, copied or shared last. */
  const [kept, setKept] = useState(text);
  const unsaved = text !== kept;
  // Before anything else can happen: Back right after typing must ask.
  useLayoutEffect(() => onUnsaved(unsaved), [unsaved, onUnsaved]);
  return (
    <div className="space-y-3">
      <TodayPicker
        // Blocked tasks have their own part of the text.
        started={started.filter((item) => !isTaggedBlocked(item))}
        upNext={upNext.filter((item) => !isTaggedBlocked(item))}
        text={text}
        onChange={setText}
      />
      <ShareableText
        name="Standup"
        text={text}
        onChange={setText}
        onSent={() => setKept(text)}
      />
    </div>
  );
}
