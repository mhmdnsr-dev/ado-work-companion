'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown, ListChecks } from 'lucide-react';

import type {
  MyWork,
  MyWorkFolder,
  WorkItemStateLookup,
  WorkItemTypeLookup,
} from '@core/domain';
import { Button } from '@/components/ui/button';
import { TaskFolder } from '@/features/my-work/task-folder';
import { tasksAndHoursLeft } from '@/features/work-items/work-item-visuals';
import type { TaskRowActions } from '@/features/my-work/task-row';
import { SelectButton } from '@/features/work-items/select-button';
import { useStoryColors } from '@/hooks';
import { cn } from '@/lib/utils';

const idsOf = (folders: MyWorkFolder[]) =>
  folders.flatMap(({ items }) => items.map((item) => item.id!));

const FOLDERS = 'grid-cols-1 items-start gap-2.5 md:grid-cols-2 md:gap-4 xl:grid-cols-3';

/** Says why a section is empty, so it never just disappears. */
function EmptySection({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-card px-panel py-6 text-center text-muted-foreground">
      {children}
    </p>
  );
}

/** My tasks by User Story, then the ones in other sprints. */
export function WorkSections({
  work,
  onTemplates,
  ...folderProps
}: {
  work: MyWork;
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
  const showLater = laterOpen ?? work.next.length === 0;
  const nowIds = idsOf(work.folders);
  const laterIds = idsOf(work.later);
  const colors = useStoryColors(
    [...work.folders, ...work.later].flatMap(({ story }) => story?.id ?? []),
  );
  const colorOf = ({ story }: MyWorkFolder) => colors.get(story?.id ?? 0);

  return (
    <>
      <section aria-labelledby="now-heading" className="space-y-2.5">
        <h2 id="now-heading" className="sr-only">
          Current tasks
        </h2>
        {nowIds.length > 0 ? (
          <>
            <div className="-my-1.5 flex min-h-control items-center justify-between gap-3 px-1">
              <p className="text-meta text-muted-foreground tabular-nums">
                {tasksAndHoursLeft(nowIds.length, work.hours)}
                {work.folders.some(({ current }) => current) ? '' : '. None in progress.'}
              </p>
              <SelectButton
                selection={folderProps.selection}
                ids={nowIds}
                list="Current tasks"
              />
            </div>
            <div className={cn('grid', FOLDERS)}>
              {work.folders.map((folder) => (
                <TaskFolder
                  key={folder.story?.id ?? 0}
                  folder={folder}
                  large={work.current}
                  color={colorOf(folder)}
                  leftover={work.leftover}
                  {...folderProps}
                />
              ))}
            </div>
          </>
        ) : null}
        {work.next.length === 0 ? (
          <>
            {/* With tasks above, nothing is missing: they have all been started. */}
            {nowIds.length === 0 ? (
              <EmptySection>
                You have no open tasks in this sprint. Your other tasks are below.
              </EmptySection>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="md"
              className="w-full md:w-auto md:px-6"
              onClick={onTemplates}
            >
              <ListChecks className="size-4.5" aria-hidden />
              Add tasks from a template
            </Button>
          </>
        ) : null}
      </section>

      {laterIds.length > 0 ? (
        <section aria-labelledby="later-heading" className="space-y-2.5">
          <h2 id="later-heading">
            <button
              type="button"
              aria-expanded={showLater}
              aria-controls="later-list"
              onClick={() => setLaterOpen(!showLater)}
              className="flex min-h-control-lg w-full items-center gap-2 rounded-xl bg-card px-card text-left text-item focus-visible:rounded-xl"
            >
              Other sprints
              <span className="ms-auto text-meta text-muted-foreground tabular-nums">
                {tasksAndHoursLeft(laterIds.length, 0)}
              </span>
              <ChevronDown
                className={cn(
                  'size-5 text-muted-foreground transition-transform duration-quick',
                  showLater && 'rotate-180',
                )}
                aria-hidden
              />
            </button>
          </h2>
          <div id="later-list" hidden={!showLater} className="space-y-2.5">
            <div className="-my-1.5 flex justify-end px-1">
              <SelectButton
                selection={folderProps.selection}
                ids={laterIds}
                list="Other sprints"
              />
            </div>
            <div className={cn('grid', FOLDERS)}>
              {work.later.map((folder) => (
                <TaskFolder
                  key={folder.story?.id ?? 0}
                  folder={folder}
                  color={colorOf(folder)}
                  showSprint
                  {...folderProps}
                />
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="later-heading"
          className="flex min-h-control-lg items-center justify-between gap-2 rounded-xl bg-card px-card"
        >
          <h2 id="later-heading" className="text-item">
            Other sprints
          </h2>
          <p className="text-meta text-muted-foreground">No tasks</p>
        </section>
      )}
    </>
  );
}
