'use client';

import {
  fieldNumber,
  fieldString,
  iterationLabel,
  type MyWorkGroup,
  type WorkItemTypeLookup,
} from '@core/domain';
import { CommentIcon, StoryIcon } from '@/components/icons';
import { formatHours, workItemTypeVisual } from '@/features/work-items/work-item-visuals';

/** One User Story with my not-started tasks under it. */
export function StoryGroup({
  group,
  typeLookup,
  showSprint = false,
  onOpen,
  onComment,
}: {
  group: MyWorkGroup;
  typeLookup: WorkItemTypeLookup;
  /** Names each item's sprint, for lists that mix several. */
  showSprint?: boolean;
  onOpen: (id: number) => void;
  onComment: (id: number) => void;
}) {
  const { story, items } = group;
  const title = story ? fieldString(story, 'System.Title') || 'Untitled' : '';
  const comments = story ? (fieldNumber(story, 'System.CommentCount') ?? 0) : 0;

  return (
    <section
      aria-label={story ? title : 'No User Story'}
      className="overflow-hidden rounded-xl bg-card"
    >
      {story?.id != null ? (
        <button
          type="button"
          onClick={() => onComment(story.id!)}
          aria-label={`Comment on ${fieldString(story, 'System.WorkItemType')}: ${title}. ${comments} comment${comments === 1 ? '' : 's'}`}
          className="flex min-h-12 w-full items-center gap-2.5 px-4 text-left text-sm font-bold focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
        >
          <StoryIcon className="size-[18px] shrink-0" />
          <span dir="auto" className="min-w-0 flex-1 truncate">
            {title}
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-action tabular-nums">
            <CommentIcon className="size-5" />
            {comments}
          </span>
        </button>
      ) : null}
      <ul
        className={
          story
            ? 'divide-y divide-border border-t border-border'
            : 'divide-y divide-border'
        }
      >
        {items.map((item) => {
          const type = fieldString(item, 'System.WorkItemType');
          const TypeIcon = workItemTypeVisual(
            type,
            typeLookup.get(type.trim().toLowerCase()),
          ).icon;
          const remaining = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
          const itemTitle = fieldString(item, 'System.Title') || 'Untitled';
          const state = fieldString(item, 'System.State');
          const sprint = showSprint ? iterationLabel(item) : '';
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onOpen(item.id!)}
                aria-label={[
                  `Open ${type} ${item.id}: ${itemTitle}`,
                  state,
                  sprint,
                  remaining == null ? null : `${formatHours(remaining)} hours left`,
                ]
                  .filter(Boolean)
                  .join(', ')}
                className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-action [--icon-cut:var(--accent)]">
                  <TypeIcon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    dir="auto"
                    className="line-clamp-2 text-[0.9375rem] leading-5 font-semibold break-words"
                  >
                    {itemTitle}
                  </span>
                  <span className="mt-0.5 block text-[0.8125rem] leading-4.5 text-muted-foreground">
                    {[state, sprint].filter(Boolean).join(' · ')}
                  </span>
                </span>
                {remaining == null ? null : (
                  <span className="shrink-0 text-[0.8125rem] font-semibold text-muted-foreground">
                    <span className="text-lg font-bold text-foreground tabular-nums">
                      {formatHours(remaining)}
                    </span>{' '}
                    h
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
