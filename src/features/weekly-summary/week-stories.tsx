'use client';

import type { StoryHours } from '@core/domain';
import { StoryIcon } from '@/components/icons';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { useStoryColors } from '@/hooks';
import { cn } from '@/lib/utils';

/** The week's hours by User Story, each in its own colour. */
export function WeekStories({ stories }: { stories: StoryHours[] }) {
  const colors = useStoryColors(stories.flatMap(({ id }) => (id === null ? [] : [id])));
  const most = Math.max(...stories.map(({ hours }) => hours));
  return (
    <ul aria-label="Hours by User Story" className="space-y-3">
      {stories.map(({ id, title, hours }) => (
        <li
          key={id ?? 'none'}
          data-tone={id === null ? undefined : colors.get(id)}
          className={cn('flex items-center gap-3', id === null && 'tone-none')}
        >
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-sm bg-tone-deep text-on-fill"
          >
            <StoryIcon className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-3">
              <span dir="auto" className="line-clamp-2 min-w-0 flex-1 break-words">
                {title}
              </span>
              <span className="shrink-0 text-label tabular-nums">
                {formatHours(hours)} h
              </span>
            </span>
            <span
              aria-hidden
              className="mt-1 block h-2 overflow-hidden rounded-full bg-tone-soft"
            >
              <span
                className="block h-full rounded-full bg-tone-deep"
                style={{ width: `${(100 * hours) / most}%` }}
              />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
