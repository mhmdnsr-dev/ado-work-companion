'use client';

import type { ReactNode } from 'react';

import {
  fieldNumber,
  fieldString,
  getWorkItemChildIds,
  remainingHours,
  workItemStateCategory,
  type WorkItemStateLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { SheetTitle } from '@/components/ui/sheet';
import { HoursMeter } from '@/features/work-items/hours-meter';
import { StateButton } from '@/features/work-items/state-button';
import { StoryFolder } from '@/features/work-items/story-folder';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { formatHours, noHoursText } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/** The full title, the state, and the hours left, with the hours form under them. */
export function TaskSummary({
  item,
  stateLookup,
  onChangeState,
  children,
}: {
  item: WorkItem;
  stateLookup?: WorkItemStateLookup;
  onChangeState: () => void;
  children?: ReactNode;
}) {
  const remaining = remainingHours(item);
  const estimate = fieldNumber(item, 'Microsoft.VSTS.Scheduling.OriginalEstimate');
  return (
    <div className="space-y-2.5 px-4 pt-3 pb-2">
      <SheetTitle dir="auto" className="text-heading break-words">
        {fieldString(item, 'System.Title') || 'Untitled'}
      </SheetTitle>
      <div className="flex flex-wrap items-center gap-2">
        <StateButton
          state={fieldString(item, 'System.State')}
          category={workItemStateCategory(item, stateLookup)}
          onClick={onChangeState}
        />
        {hasHourFields(item) ? (
          <p className="ms-auto shrink-0 text-meta text-muted-foreground">
            {remaining == null ? (
              noHoursText(item)
            ) : (
              <>
                <span className="text-title text-foreground tabular-nums">
                  {formatHours(remaining)}
                </span>{' '}
                h left{estimate ? ` of ${formatHours(estimate)}` : ''}
              </>
            )}
          </p>
        ) : null}
      </div>
      {hasHourFields(item) ? <HoursMeter item={item} /> : null}
      {children}
    </div>
  );
}

/** Puts the item in its User Story's folder. A story is framed in its own colour. */
export function InStory({
  story,
  color,
  project,
  onOpenItem,
  children,
}: {
  story: WorkItem | null;
  /** From `useStoryColors`: the story's, or the item's own when it is one. */
  color?: number;
  project: string;
  onOpenItem: (id: number) => void;
  children: ReactNode;
}) {
  if (!story)
    return (
      <div className={cn('rounded-folder', color ? 'bg-tone-soft p-1' : 'bg-card')}>
        <div className={cn(color && 'rounded-lg bg-card')}>{children}</div>
      </div>
    );
  const items = getWorkItemChildIds(story).length;
  return (
    <StoryFolder
      story={story}
      color={color}
      project={project}
      summary={[
        `${fieldString(story, 'System.WorkItemType')} ${story.id}`,
        items > 0 ? `${items} item${items === 1 ? '' : 's'}` : '',
      ]
        .filter(Boolean)
        .join(', ')}
      opens="story"
      onOpenStory={() => onOpenItem(story.id!)}
    >
      {children}
    </StoryFolder>
  );
}
