'use client';

import { UserRoundPen } from 'lucide-react';

import { formatWhen } from '@/components/shared/format-when';
import { useSinceLastLook } from '@/features/work-items/use-seen-items';
import type { WorkItem } from '@core/types';
import { cn } from '@/lib/utils';

const SHOWN = 3;

/** On a task in a list: who changed it since I last opened it, and how. */
export function ChangedMark({ text, className }: { text?: string; className?: string }) {
  if (!text) return null;
  return (
    <span className={cn('flex items-start gap-1.5 text-label text-action', className)}>
      <UserRoundPen className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span dir="auto" className="line-clamp-2 min-w-0 break-words">
        {text}
      </span>
    </span>
  );
}

/** On an open task: what others changed since I last opened it. */
export function SinceLastLook({ item, project }: { item: WorkItem; project: string }) {
  const entries = useSinceLastLook(item, project);
  if (entries.length === 0) return null;
  const more = entries.length - SHOWN;
  return (
    <section aria-label="Since you last looked" className="rounded-xl bg-accent p-4">
      <h3 className="flex items-center gap-1.5 text-label text-action">
        <UserRoundPen className="size-4 shrink-0" aria-hidden />
        Since you last looked
      </h3>
      <ul className="mt-1.5 space-y-1.5">
        {entries.slice(0, SHOWN).map(({ rev, who, date, changes }) => (
          <li key={rev} className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p className="min-w-0 text-item break-words">{changes.join(', ')}</p>
            <p className="text-meta text-muted-foreground">
              {[who, formatWhen(date)].filter(Boolean).join(', ')}
            </p>
          </li>
        ))}
      </ul>
      {more > 0 ? (
        <p className="mt-2 text-meta text-muted-foreground">
          {more} more in History below.
        </p>
      ) : null}
    </section>
  );
}
