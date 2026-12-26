'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, CircleCheck, FolderKanban, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import {
  buildMyWork,
  buildWorkItemsListWiql,
  currentIterationPaths,
  findCurrentIterationPath,
  getWorkItemParentId,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { AppBarActions } from '@/components/layout/app-bar-actions';
import { useConnection } from '@/components/providers';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { FocusCard } from '@/features/my-work/focus-card';
import { LogTimeSheet } from '@/features/work-items/log-time-sheet';
import { StateSheet } from '@/features/work-items/state-sheet';
import { StoryGroup } from '@/features/my-work/story-group';
import { HoursTodayButton, TimesheetSheet, useTimesheet } from '@/features/timesheet';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { WorkItemCreateDialog } from '@/features/work-items/work-item-create-dialog';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

const WorkItemDetailSheet = dynamic(
  () =>
    import('@/features/work-items/work-item-detail-sheet').then((mod) => ({
      default: mod.WorkItemDetailSheet,
    })),
  { ssr: false },
);

const MAX_ITEMS = 200;

interface MyWorkData {
  items: WorkItem[];
  parents: Map<number, WorkItem>;
}

export function MyWorkView() {
  const { settings } = useConnection();
  const project = settings.project?.trim() ?? '';

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {project ? (
        <MyWorkContent
          key={`${settings.organization}::${project}`}
          organization={settings.organization}
          project={project}
        />
      ) : (
        <>
          <PageHeader />
          <EmptyState
            icon={FolderKanban}
            title="Choose a project first"
            description="Your work lives inside a project. Pick one in Settings."
            action={
              <Button asChild className="touch-target h-11">
                <Link href="/settings">Open Settings</Link>
              </Button>
            }
          />
        </>
      )}
    </div>
  );
}

/** Phones show the title in the app bar and create from the floating button. */
function PageHeader({ onCreate, hours }: { onCreate?: () => void; hours?: ReactNode }) {
  return (
    <header className="hidden items-center justify-between gap-4 md:flex">
      <h1 className="me-auto text-3xl font-extrabold">My Work</h1>
      {hours}
      {onCreate ? (
        <Button type="button" className="h-11 px-5" onClick={onCreate}>
          <Plus className="size-4" aria-hidden />
          New work item
        </Button>
      ) : null}
    </header>
  );
}

function MyWorkContent({
  organization,
  project,
}: {
  organization: string;
  project: string;
}) {
  const { api } = useConnection();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<{ kind: 'state' | 'log'; id: number } | null>(
    null,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [timesheetOpen, setTimesheetOpen] = useState(false);
  const timesheet = useTimesheet(project);
  /** Null until the person decides; until then it opens when nothing is next. */
  const [laterOpen, setLaterOpen] = useState<boolean | null>(null);

  const itemParam = searchParams.get('item');
  const selectedId = itemParam && /^\d+$/.test(itemParam) ? Number(itemParam) : null;

  const options = useProjectOptions({
    organization,
    project,
    loadPeople: createOpen,
  });

  const workQuery = useQuery({
    queryKey: adoQueryKeys.workItems.list(organization, project, { view: 'my-work' }),
    enabled: Boolean(api),
    // The app is often reopened from the background, so catch up then.
    refetchOnWindowFocus: true,
    queryFn: async ({ signal }): Promise<MyWorkData> => {
      if (!api) throw new Error('Connection is not ready.');
      const found = await api.queryByWiql({
        query: buildWorkItemsListWiql({ project, assignedTo: '@Me', stateScope: 'open' }),
        top: MAX_ITEMS,
        project,
        signal,
      });
      const ids = (found.data.workItems ?? []).map((reference) => reference.id);
      const items = await fetchWorkItemsByIds(api, project, ids, signal);
      const parents = new Map<number, WorkItem>();
      for (const item of items) if (item.id != null) parents.set(item.id, item);
      const missing = items
        .map(getWorkItemParentId)
        .filter((id): id is number => id != null && !parents.has(id));
      for (const parent of await fetchWorkItemsByIds(api, project, missing, signal)) {
        if (parent.id != null) parents.set(parent.id, parent);
      }
      return { items, parents };
    },
  });

  const { iterations, stateLookup } = options;
  const data = workQuery.data;
  const work = useMemo(
    () =>
      data
        ? buildMyWork({
            ...data,
            currentIterations: currentIterationPaths(iterations),
            stateLookup,
          })
        : null,
    [data, iterations, stateLookup],
  );
  const actionItem = data?.items.find((item) => item.id === action?.id);

  function open(id: number, focus?: 'comments' | 'story') {
    const next = new URLSearchParams(searchParams.toString());
    next.set('item', String(id));
    if (focus) next.set('focus', focus);
    else next.delete('focus');
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }

  function closeItem() {
    const next = new URLSearchParams(searchParams.toString());
    next.delete('item');
    next.delete('focus');
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all });
  }

  const loggable = (items: WorkItem[]) => items.filter(hasHourFields);
  const hoursButton = (
    <HoursTodayButton timesheet={timesheet} onOpen={() => setTimesheetOpen(true)} />
  );
  const story = (item: WorkItem) => data?.parents.get(getWorkItemParentId(item) ?? 0);
  const count = (groups: { items: WorkItem[] }[]) =>
    groups.reduce((sum, group) => sum + group.items.length, 0);
  const groupProps = {
    typeLookup: options.typeLookup,
    onOpen: (id: number) => open(id),
    onComment: (id: number) => open(id, 'comments'),
    onChangeState: (id: number) => setAction({ kind: 'state', id }),
    onLogTime: (id: number) => setAction({ kind: 'log', id }),
  };
  const sprintOptions = iterations.map((iteration) => ({
    value: iteration.path || iteration.name,
    label: iteration.name,
    description: iteration.path,
  }));

  // Sections depend on sprint dates and process states, so wait for all three
  // instead of letting items jump between them.
  const loading =
    workQuery.isLoading || options.typesLoading || options.iterationsLoading;

  let content;
  if (workQuery.isError) {
    content = (
      <ErrorState
        title="Could not load your work"
        error={workQuery.error}
        onRetry={() => void workQuery.refetch()}
        retrying={workQuery.isFetching}
      />
    );
  } else if (loading || !work) {
    content = (
      <div role="status" className="space-y-4">
        <span className="sr-only">Loading your work…</span>
        <Skeleton className="h-70 rounded-[1.75rem]" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  } else if (work.focus.length + work.next.length + work.later.length === 0) {
    content = (
      <EmptyState
        icon={CircleCheck}
        title="Nothing assigned to you"
        description="New tasks show up here. You can also look for one in Search."
        action={
          <Button asChild variant="outline" className="touch-target h-11">
            <Link href="/search">Open Search</Link>
          </Button>
        }
      />
    );
  } else {
    const laterCount = count(work.later);
    const showLater = laterOpen ?? work.next.length === 0;
    content = (
      <>
        <section aria-labelledby="focus-heading">
          <h2 id="focus-heading" className="sr-only">
            In progress, {work.focus.length}
          </h2>
          {work.focus.length === 0 ? (
            <p className="rounded-xl bg-card px-5 py-8 text-center text-muted-foreground">
              Nothing in progress. Open a task below to start it.
            </p>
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
                    onOpen={open}
                    onComment={(id) => open(id, 'comments')}
                    onCommentStory={(id) => open(id, 'story')}
                    onChangeState={(target) =>
                      setAction({ kind: 'state', id: target.id! })
                    }
                    onLogTime={(target) => setAction({ kind: 'log', id: target.id! })}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        {work.next.length > 0 ? (
          <section aria-labelledby="next-heading" className="space-y-2">
            <div className="flex items-baseline justify-between gap-3 px-1.5">
              <h2 id="next-heading" className="text-lg font-bold">
                Up next
              </h2>
              <p className="text-sm text-muted-foreground tabular-nums">
                {count(work.next)} item{count(work.next) === 1 ? '' : 's'}
                {work.nextHours > 0 ? `, ${formatHours(work.nextHours)} h left` : ''}
              </p>
            </div>
            <div className="grid items-start gap-2 md:grid-cols-2 md:gap-4">
              {work.next.map((group) => (
                <StoryGroup key={group.story?.id ?? 0} group={group} {...groupProps} />
              ))}
            </div>
          </section>
        ) : null}

        {laterCount > 0 ? (
          <section aria-labelledby="later-heading" className="space-y-2">
            <h2 id="later-heading">
              <button
                type="button"
                aria-expanded={showLater}
                aria-controls="later-list"
                onClick={() => setLaterOpen(!showLater)}
                className="flex min-h-11 w-full items-center gap-2 px-1.5 text-left text-lg font-bold"
              >
                Other sprints
                <span className="text-sm font-normal text-muted-foreground tabular-nums">
                  {laterCount}
                </span>
                <ChevronDown
                  className={cn(
                    'ms-auto size-5 text-muted-foreground transition-transform duration-(--duration-quick)',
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
        ) : null}

        <Button
          type="button"
          variant="ghost"
          className="touch-target h-11 self-center text-muted-foreground"
          disabled={workQuery.isFetching}
          onClick={() => void workQuery.refetch()}
        >
          <RefreshCw
            className={cn('size-4', workQuery.isFetching && 'animate-spin')}
            aria-hidden
          />
          Refresh
        </Button>
      </>
    );
  }

  return (
    <>
      <AppBarActions>{hoursButton}</AppBarActions>
      <PageHeader onCreate={() => setCreateOpen(true)} hours={hoursButton} />
      {content}

      {action && actionItem ? (
        action.kind === 'state' ? (
          <StateSheet
            item={actionItem}
            project={project}
            onUpdated={refresh}
            onClose={() => setAction(null)}
          />
        ) : (
          <LogTimeSheet
            item={actionItem}
            project={project}
            onUpdated={refresh}
            onClose={() => setAction(null)}
          />
        )
      ) : null}

      {timesheetOpen ? (
        <TimesheetSheet
          timesheet={timesheet}
          tasks={loggable([
            ...(work?.focus ?? []),
            ...(work?.next.flatMap((group) => group.items) ?? []),
          ])}
          moreTasks={loggable(work?.later.flatMap((group) => group.items) ?? [])}
          project={project}
          onOpenItem={(id) => {
            setTimesheetOpen(false);
            open(id);
          }}
          onUpdated={refresh}
          onClose={() => setTimesheetOpen(false)}
        />
      ) : null}

      <WorkItemCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        project={project}
        people={options.people}
        iterations={sprintOptions}
        workItemTypes={options.workItemTypes.map((type) => type.name)}
        defaultIterationPath={findCurrentIterationPath(iterations)}
        onCreated={(item) => {
          void refresh();
          if (item.id) {
            toast.success(`Created #${item.id}`);
            open(item.id);
          }
        }}
      />

      <WorkItemDetailSheet
        open={selectedId !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) closeItem();
        }}
        workItemId={selectedId}
        project={project}
        onChanged={() => void refresh()}
      />

      <Button
        type="button"
        size="icon"
        className="above-tab-bar fixed right-4 z-30 size-14 shadow-lg md:hidden"
        onClick={() => setCreateOpen(true)}
        aria-label="New work item"
      >
        <Plus className="size-6" />
      </Button>
    </>
  );
}
