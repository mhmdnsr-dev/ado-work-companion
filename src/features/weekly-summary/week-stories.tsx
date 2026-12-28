'use client';

import type { StoryHours } from '@core/domain';
import { StoryMark } from '@/components/shared/story-mark';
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
          <StoryMark color={id === null ? undefined : colors.get(id)} />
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
                className="block h-full rounded-full bg-tone-mark"
                style={{ width: `${(100 * hours) / most}%` }}
              />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
