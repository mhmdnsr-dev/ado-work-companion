'use client';

import { X } from 'lucide-react';

import { workItemNudge, type WorkItemStateLookup } from '@core/domain';
import type { WorkItem } from '@core/types';
import { useDismissedNudges } from '@/features/work-items/use-dismissed-nudges';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { cn } from '@/lib/utils';

/**
 * One line about stuck work. Tapping it opens the matching sheet, and the
 * cross hides it until the item changes.
 */
export function Nudge({
  item,
  stateLookup,
  onMove,
  onLogTime,
  onComment,
  className,
}: {
  item: WorkItem;
  stateLookup?: WorkItemStateLookup;
  onMove: () => void;
  onLogTime: () => void;
  onComment: () => void;
  className?: string;
}) {
  const { isDismissed, dismiss } = useDismissedNudges();
  const nudge = workItemNudge(item, stateLookup);
  if (!nudge || isDismissed(item)) return null;

  const logsHours = hasHourFields(item);
  const { text, ask, run } =
    nudge.kind === 'no-hours-left'
      ? { text: 'No hours left.', ask: 'Move it?', run: onMove }
      : nudge.kind === 'blocked'
        ? { text: 'Blocked.', ask: 'Add a comment?', run: onComment }
        : {
            text: `Nothing changed for ${nudge.days} days.`,
            ask: logsHours ? 'Log time?' : 'Add a comment?',
            run: logsHours ? onLogTime : onComment,
          };

  return (
    <div
      data-slot="nudge"
      className={cn(
        'flex items-stretch overflow-hidden rounded-lg bg-alert-soft text-meta text-alert-text',
        className,
      )}
    >
      <button
        type="button"
        onClick={run}
        className="min-h-control min-w-0 flex-1 py-2 ps-3.5 text-left focus-visible:rounded-lg focus-visible:ring-current focus-visible:ring-offset-0 focus-visible:ring-inset"
      >
        {text} <span className="font-semibold underline underline-offset-3">{ask}</span>
      </button>
      <button
        type="button"
        onClick={() => dismiss(item)}
        aria-label={`Dismiss: ${text}`}
        title="Dismiss"
        className="grid w-control shrink-0 place-items-center focus-visible:rounded-lg focus-visible:ring-current focus-visible:ring-offset-0 focus-visible:ring-inset"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
