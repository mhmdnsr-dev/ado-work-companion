'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Timer } from 'lucide-react';

import { fieldString, formatElapsed, type TaskTimer } from '@core/domain';
import { useConnection } from '@/components/providers';
import { useElapsed, useTaskTimers } from '@/features/timer/use-task-timers';
import { workItemQuery } from '@/features/work-items/item-queries';
import { useOpenItem } from '@/hooks';
import { afterClosing } from '@/lib/back-stack';
import { cn } from '@/lib/utils';

/** Pages that show the task screen over themselves. */
const LIST_PAGES = ['/my-work', '/inbox', '/sprint', '/search', '/queries'];

/** On every page: the timer that runs, and time that isn't logged yet. */
export function TimerLine({ className }: { className?: string }) {
  const { timers, stop } = useTaskTimers();
  const pathname = usePathname();
  const router = useRouter();
  const { open } = useOpenItem();
  if (timers.length === 0) return null;

  function openTask(id: number) {
    if (LIST_PAGES.includes(pathname)) open(id);
    else afterClosing(() => router.push(`/my-work?item=${id}`));
  }
  return (
    <ul
      aria-label="Timers"
      className={cn('divide-y divide-border rounded-lg bg-card', className)}
    >
      {timers.map((timer) => (
        <TimerRow
          key={timer.itemId}
          timer={timer}
          onOpen={() => openTask(timer.itemId)}
          onStop={() => {
            // Its hours are filled in there, to check and log.
            if (stop(timer.itemId)) openTask(timer.itemId);
          }}
        />
      ))}
    </ul>
  );
}

function TimerRow({
  timer,
  onOpen,
  onStop,
}: {
  timer: TaskTimer;
  onOpen: () => void;
  onStop: () => void;
}) {
  const { api } = useConnection();
  const { organization, project, itemId } = timer;
  const itemQuery = useQuery(workItemQuery({ api, organization, project }, itemId));
  const item = itemQuery.data?.data;
  const title = (item && fieldString(item, 'System.Title')) || `#${itemId}`;
  const running = timer.startedAt !== null;
  const time = formatElapsed(useElapsed(timer));
  return (
    <li className="flex items-center">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${running ? 'Timer running' : 'Not logged'}, ${time}: ${title}`}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 ps-3.5 text-left text-meta focus-visible:rounded-lg"
      >
        <Timer
          className={cn(
            'size-4 shrink-0',
            running ? 'text-action' : 'text-muted-foreground',
          )}
          aria-hidden
        />
        <span className="shrink-0 font-semibold tabular-nums">{time}</span>
        <span dir="auto" className="min-w-0 truncate">
          {title}
        </span>
      </button>
      <button
        type="button"
        onClick={running ? onStop : onOpen}
        aria-label={`${running ? 'Stop timer' : 'Log'}: ${title}`}
        className="min-h-11 shrink-0 px-3.5 text-label text-action focus-visible:rounded-lg"
      >
        {running ? 'Stop' : 'Log'}
      </button>
    </li>
  );
}
