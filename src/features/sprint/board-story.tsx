import { fieldString, type BoardStory } from '@core/domain';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

export function boardStoryName({ id, story }: BoardStory): string {
  if (story) return fieldString(story, 'System.Title') || 'Untitled';
  return id == null ? 'No User Story' : `Parent #${id}`;
}

/** Hours finished out of all hours, as a bar with the numbers in words. */
export function StoryHours({
  group,
  inline = false,
  className,
}: {
  group: Pick<BoardStory, 'completedHours' | 'remainingHours'>;
  /** The words beside the bar instead of under it. */
  inline?: boolean;
  className?: string;
}) {
  const total = group.completedHours + group.remainingHours;
  if (total <= 0) return null;
  return (
    <div className={cn(inline ? 'flex items-center gap-3' : 'space-y-1.5', className)}>
      <div
        aria-hidden
        className={cn(
          'h-2 overflow-hidden rounded-full',
          inline ? 'min-w-0 flex-1 bg-card' : 'bg-track',
        )}
      >
        <div
          className="h-full rounded-full bg-hours"
          style={{ width: `${(100 * group.completedHours) / total}%` }}
        />
      </div>
      <p
        className={cn(
          'text-[0.8125rem]',
          inline ? 'shrink-0 tabular-nums' : 'text-muted-foreground',
        )}
      >
        {formatHours(group.completedHours)} of {formatHours(total)} h finished
      </p>
    </div>
  );
}
