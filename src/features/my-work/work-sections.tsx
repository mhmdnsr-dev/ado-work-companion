'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown, ListChecks } from 'lucide-react';

import {
  getWorkItemParentId,
  type MyWork,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { Button } from '@/components/ui/button';
import { FocusCard } from '@/features/my-work/focus-card';
import { StoryGroup } from '@/features/my-work/story-group';
import type { TaskRowActions } from '@/features/my-work/task-row';
import { SelectButton } from '@/features/work-items/select-button';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

const count = (groups: { items: WorkItem[] }[]) =>
  groups.reduce((sum, group) => sum + group.items.length, 0);

/** Says why a section is empty, so it never just disappears. */
function EmptySection({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-card px-5 py-6 text-center text-muted-foreground">
      {children}
    </p>
  );
}

/** What I'm on, what's next, and everything else. */
export function WorkSections({
  work,
  parents,
  onCommentStory,
  onTemplates,
  ...groupProps
}: {
  work: MyWork;
  parents: ReadonlyMap<number, WorkItem>;
  project: string;
  typeLookup: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  /** Opens the task with the comment box on its User Story. */
  onCommentStory: (id: number) => void;
  /** Fills the sprint from a task template. */
  onTemplates: () => void;
} & TaskRowActions) {
  /** Null until the person decides; until then it opens when nothing is next. */
  const [laterOpen, setLaterOpen] = useState<boolean | null>(null);
  const story = (item: WorkItem) => parents.get(getWorkItemParentId(item) ?? 0);
  const laterCount = count(work.later);
  const showLater = laterOpen ?? work.next.length === 0;
  const idsOf = (groups: MyWork['next']) =>
    groups.flatMap((group) => group.items.map((item) => item.id!));

  return (
    <>
      <section aria-labelledby="focus-heading">
        <h2 id="focus-heading" className="sr-only">
          In progress, {work.focus.length}
        </h2>
        {work.focus.length === 0 ? (
          <EmptySection>Nothing in progress. Open a task below to start it.</EmptySection>
        ) : (
          <ul className="-mx-3.5 flex snap-x snap-mandatory scroll-px-3.5 scrollbar-none gap-2.5 overflow-x-auto px-3.5 py-1 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 xl:grid-cols-3">
            {work.focus.map((item) => (
              <li
                key={item.id}
                className={cn(
                  'shrink-0 snap-start md:w-auto',
                  // A slice of the next card shows there is more to swipe to.
                  work.focus.length > 1 ? 'w-[calc(100%-1.75rem)]' : 'w-full',
                )}
              >
                <FocusCard
                  item={item}
                  story={story(item) ?? null}
                  stateLookup={groupProps.stateLookup}
                  onOpen={groupProps.onOpen}
                  onComment={groupProps.onComment}
                  onCommentStory={onCommentStory}
                  onChangeState={(target) => groupProps.onChangeState(target.id!)}
                  onLogTime={(target) => groupProps.onLogTime(target.id!)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="next-heading" className="space-y-2">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 px-1.5">
          <h2 id="next-heading" className="text-lg font-bold">
            Up next
          </h2>
          {work.next.length > 0 ? (
            <div className="flex items-center gap-1">
              <p className="text-sm text-muted-foreground tabular-nums">
                {count(work.next)} item{count(work.next) === 1 ? '' : 's'}
                {work.nextHours > 0 ? `, ${formatHours(work.nextHours)} h left` : ''}
              </p>
              <SelectButton
                selection={groupProps.selection}
                ids={idsOf(work.next)}
                list="Up next"
              />
            </div>
          ) : null}
        </div>
        {work.next.length > 0 ? (
          <div className="grid items-start gap-2 md:grid-cols-2 md:gap-4">
            {work.next.map((group) => (
              <StoryGroup
                key={group.story?.id ?? 0}
                group={group}
                leftover={work.leftover}
                {...groupProps}
              />
            ))}
          </div>
        ) : (
          <>
            <EmptySection>
              {laterCount > 0
                ? 'Nothing left to start in this sprint. Your other tasks are below.'
                : 'Nothing left to start. New tasks assigned to you show up here.'}
            </EmptySection>
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full md:w-auto md:px-6"
              onClick={onTemplates}
            >
              <ListChecks className="size-4.5" aria-hidden />
              Add tasks from a template
            </Button>
          </>
        )}
      </section>

      {laterCount > 0 ? (
        <section aria-labelledby="later-heading" className="space-y-2">
          <h2 id="later-heading">
            <button
              type="button"
              aria-expanded={showLater}
              aria-controls="later-list"
              onClick={() => setLaterOpen(!showLater)}
              className="flex min-h-13 w-full items-center gap-2 rounded-xl bg-card px-4 text-left font-bold focus-visible:rounded-xl"
            >
              Other sprints
              <span className="ms-auto text-sm font-normal text-muted-foreground tabular-nums">
                {laterCount} item{laterCount === 1 ? '' : 's'}
              </span>
              <ChevronDown
                className={cn(
                  'size-5 text-muted-foreground transition-transform duration-(--duration-quick)',
                  showLater && 'rotate-180',
                )}
                aria-hidden
              />
            </button>
          </h2>
          <div
            id="later-list"
            hidden={!showLater}
            className={cn(
              'items-start gap-2 md:grid-cols-2 md:gap-4',
              showLater && 'grid',
            )}
          >
            <div className="-my-1 flex justify-end px-1.5 md:col-span-2">
              <SelectButton
                selection={groupProps.selection}
                ids={idsOf(work.later)}
                list="Other sprints"
              />
            </div>
            {work.later.map((group) => (
              <StoryGroup
                key={group.story?.id ?? 0}
                group={group}
                showSprint
                {...groupProps}
              />
            ))}
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="later-heading"
          className="flex min-h-13 items-center justify-between gap-2 rounded-xl bg-card px-4"
        >
          <h2 id="later-heading" className="font-bold">
            Other sprints
          </h2>
          <p className="text-sm text-muted-foreground">No tasks</p>
        </section>
      )}
    </>
  );
}
