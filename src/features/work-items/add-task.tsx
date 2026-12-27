'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Plus } from 'lucide-react';

import { fieldString, takesTasks } from '@core/domain';
import type { WorkItem } from '@core/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Loaded on first use, like the other sheets. */
const QuickAddSheet = dynamic(
  () =>
    import('@/features/work-items/quick-add-sheet').then((mod) => ({
      default: mod.QuickAddSheet,
    })),
  { ssr: false },
);

/** A + that adds tasks to a User Story. Nothing for items that don't hold tasks. */
export function AddTask({
  story,
  project,
  label = false,
  className,
}: {
  story: WorkItem;
  project: string;
  /** Shows the words too, where there's room. */
  label?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  if (story.id == null || !takesTasks(story)) return null;
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={label ? 'default' : 'icon'}
        className={cn(
          'touch-target h-11 shrink-0 font-semibold text-action',
          !label && 'w-11',
          className,
        )}
        aria-label={`Add a task to ${fieldString(story, 'System.Title')}`}
        title="Add a task"
        onClick={() => setOpen(true)}
      >
        <Plus className="size-5" aria-hidden />
        {label ? 'Add task' : null}
      </Button>
      {open ? (
        <QuickAddSheet story={story} project={project} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}
