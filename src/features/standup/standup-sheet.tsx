'use client';

import { useRef, useState } from 'react';
import { Copy, Share2 } from 'lucide-react';
import { toast } from 'sonner';

import { buildStandupText, isTaggedBlocked, type StandupDay } from '@core/domain';
import type { WorkItem } from '@core/types';
import { ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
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
  return (
    <ActionSheet
      title="Standup"
      subject="Choose today’s tasks or edit the text before you send it."
      onClose={onClose}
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
          <Skeleton className="h-13 rounded-full" />
        </div>
      ) : (
        <StandupText last={lastDay.data} started={started} upNext={upNext} open={open} />
      )}
    </ActionSheet>
  );
}

function StandupText({
  last,
  started,
  upNext,
  open,
}: {
  last: StandupDay | null;
  started: WorkItem[];
  upNext: WorkItem[];
  open: WorkItem[];
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  // Made once: a refresh in the background must not undo someone's edits.
  const [text, setText] = useState(() =>
    buildStandupText({
      last,
      today: started.length > 0 ? started : upNext.slice(0, 3),
      open,
      now: new Date(),
    }),
  );
  const canShare = typeof navigator.share === 'function';

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Standup copied');
    } catch {
      box.current?.select();
      toast.error('Could not copy. The text is selected, so copy it yourself.');
    }
  }

  async function share() {
    try {
      await navigator.share({ text });
    } catch (error) {
      // Closing the share menu is not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      toast.error('Could not share. Try Copy instead.');
    }
  }

  return (
    <div className="space-y-3">
      <TodayPicker
        // Blocked tasks have their own part of the text.
        started={started.filter((item) => !isTaggedBlocked(item))}
        upNext={upNext.filter((item) => !isTaggedBlocked(item))}
        text={text}
        onChange={setText}
      />
      <Textarea
        ref={box}
        aria-label="Standup text"
        dir="auto"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-h-48 leading-6"
      />
      <div className="sticky bottom-0 -mx-5 flex gap-2 bg-card px-5 pt-3 pb-1">
        <Button
          type="button"
          className="h-13 flex-1 text-base font-bold"
          disabled={!text.trim()}
          onClick={() => void copy()}
        >
          <Copy className="size-5" aria-hidden />
          Copy
        </Button>
        {canShare ? (
          <Button
            type="button"
            variant="outline"
            className="h-13 flex-1 text-base font-bold"
            disabled={!text.trim()}
            onClick={() => void share()}
          >
            <Share2 className="size-5" aria-hidden />
            Share
          </Button>
        ) : null}
      </div>
    </div>
  );
}
