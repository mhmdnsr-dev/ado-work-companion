'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  CalendarRange,
  CircleCheck,
  FolderKanban,
  Megaphone,
  Plus,
  RefreshCw,
} from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import {
  buildMyWork,
  currentIterationPaths,
  recentlyEndedIterations,
  workItemStateCategory,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { AppBarActions } from '@/components/layout/app-bar-actions';
import { useConnection } from '@/components/providers';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LogTimeSheet } from '@/features/work-items/log-time-sheet';
import { StateSheet } from '@/features/work-items/state-sheet';
import { useMyWork } from '@/features/my-work/use-my-work';
import { ChangedLine } from '@/features/my-work/changed-line';
import { WorkSections } from '@/features/my-work/work-sections';
import { TemplateSheet } from '@/features/templates';
import { StandupSheet } from '@/features/standup';
import { WeeklySummarySheet } from '@/features/weekly-summary';
import { HoursTodayButton, TimesheetSheet, useTimesheet } from '@/features/timesheet';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { useChangedItems } from '@/features/work-items/use-seen-items';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { useCreateItem } from '@/features/work-items/create-item-provider';
import { SelectionBar } from '@/features/work-items/selection-bar';
import { OpenItemSheet } from '@/features/work-items/open-item-sheet';
import { useLaunchAction, useOpenItem, useSelection } from '@/hooks';
import { KeepOfflineOffer } from '@/features/offline';
import { cn } from '@/lib/utils';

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

/** Phones show the title in the app bar and create from the tab bar. */
function PageHeader({
  onCreate,
  onStandup,
  onWeek,
  hours,
}: {
  onCreate?: () => void;
  onStandup?: () => void;
  onWeek?: () => void;
  hours?: ReactNode;
}) {
  return (
    <header className="hidden items-center justify-between gap-4 md:flex">
      <h1 className="me-auto text-title">My Work</h1>
      {hours}
      {onStandup ? (
        <Button type="button" variant="outline" className="h-11 px-5" onClick={onStandup}>
          <Megaphone className="size-4" aria-hidden />
          Standup
        </Button>
      ) : null}
      {onWeek ? (
        <Button type="button" variant="outline" className="h-11 px-5" onClick={onWeek}>
          <CalendarRange className="size-4" aria-hidden />
          My week
        </Button>
      ) : null}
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
  const { open } = useOpenItem();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<{ kind: 'state' | 'log'; id: number } | null>(
    null,
  );
  const launch = useLaunchAction();
  const { create } = useCreateItem();
  useEffect(() => {
    if (launch === 'new-task') create();
  }, [launch, create]);
  const [timesheetOpen, setTimesheetOpen] = useState(launch === 'log-time');
  const selection = useSelection();
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [summary, setSummary] = useState<'standup' | 'week' | null>(null);
  const timesheet = useTimesheet(project);

  const options = useProjectOptions({
    organization,
    project,
    loadPeople: false,
  });

  const workQuery = useMyWork(organization, project);

  const { iterations, stateLookup } = options;
  const data = workQuery.data;
  const work = useMemo(
    () =>
      data
        ? buildMyWork({
            ...data,
            currentIterations: currentIterationPaths(iterations),
            endedIterations: recentlyEndedIterations(iterations),
            stateLookup,
          })
        : null,
    [data, iterations, stateLookup],
  );
  const { changed, markAllSeen } = useChangedItems(data?.items, project);
  const actionItem = data?.items.find((item) => item.id === action?.id);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all });
  }

  // Resolved work waits for someone else, so it isn't today's plan.
  const started = work?.focus.filter(
    (item) => workItemStateCategory(item, stateLookup) === 'inProgress',
  );

  const loggable = (items: WorkItem[]) => items.filter(hasHourFields);
  const hoursButton = (
    <HoursTodayButton timesheet={timesheet} onOpen={() => setTimesheetOpen(true)} />
  );
  const rowActions = {
    onOpen: (id: number) => open(id),
    onComment: (id: number) => open(id, 'comments'),
    onChangeState: (id: number) => setAction({ kind: 'state', id }),
    onLogTime: (id: number) => setAction({ kind: 'log', id }),
    selection,
    changed,
  };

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
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-80 rounded-[1.375rem]" />
        <Skeleton className="h-60 rounded-[1.375rem]" />
      </div>
    );
  } else if (work.focus.length + work.next.length + work.later.length === 0) {
    content = (
      <EmptyState
        icon={CircleCheck}
        title="Nothing assigned to you"
        description="New tasks show up here. You can also look for one in Search."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" className="h-11" onClick={() => setTemplatesOpen(true)}>
              Add tasks from a template
            </Button>
            <Button asChild variant="outline" className="touch-target h-11">
              <Link href="/search">Open Search</Link>
            </Button>
          </div>
        }
      />
    );
  } else {
    content = (
      <>
        <ChangedLine count={changed.size} onSeen={markAllSeen} />
        <WorkSections
          work={work}
          project={project}
          typeLookup={options.typeLookup}
          stateLookup={stateLookup}
          onCommentStory={(id) => open(id, 'story')}
          onTemplates={() => setTemplatesOpen(true)}
          {...rowActions}
        />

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
      <PageHeader
        onCreate={create}
        onStandup={() => setSummary('standup')}
        onWeek={() => setSummary('week')}
        hours={hoursButton}
      />
      <KeepOfflineOffer />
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

      {/* A shortcut can ask for it before the tasks are here to log on. */}
      {timesheetOpen && (!loading || workQuery.isError) ? (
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
          onStandup={() => {
            setTimesheetOpen(false);
            setSummary('standup');
          }}
          onWeek={() => {
            setTimesheetOpen(false);
            setSummary('week');
          }}
          onUpdated={refresh}
          onClose={() => setTimesheetOpen(false)}
        />
      ) : null}

      {summary === 'standup' && !loading && work ? (
        <StandupSheet
          project={project}
          started={started ?? []}
          upNext={work.next.flatMap((group) => group.items)}
          open={data?.items ?? []}
          onClose={() => setSummary(null)}
        />
      ) : null}

      {summary === 'week' && !loading && work ? (
        <WeeklySummarySheet
          project={project}
          open={[
            ...work.focus,
            ...work.next.flatMap((group) => group.items),
            ...work.later.flatMap((group) => group.items),
          ]}
          stateLookup={stateLookup}
          onClose={() => setSummary(null)}
        />
      ) : null}

      {templatesOpen ? (
        <TemplateSheet project={project} onClose={() => setTemplatesOpen(false)} />
      ) : null}

      <SelectionBar
        selection={selection}
        items={[...(work?.folders ?? []), ...(work?.later ?? [])].flatMap(
          (group) => group.items,
        )}
        project={project}
        onUpdated={refresh}
      />

      <OpenItemSheet project={project} onChanged={() => void refresh()} />
    </>
  );
}
