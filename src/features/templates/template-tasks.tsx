'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import {
  buildNewTaskPatches,
  fieldString,
  findTaskType,
  identityDisplayName,
  identityUniqueName,
  iterationLabel,
  sameTitle,
  taskHours,
  type TaskTemplate,
} from '@core/domain';
import type { IdentityRef, WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { SearchableSelect } from '@/components/shared/searchable-select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { tasksAndHours } from '@/features/templates/template-list';
import { TemplateTaskRow } from '@/features/templates/template-task-row';
import {
  usePlanSprints,
  usePlanStories,
  useStoryTaskTitles,
} from '@/features/templates/use-plan-options';
import { useSprintRoom } from '@/features/templates/use-sprint-room';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { useCurrentUser } from '@/hooks';
import { cn } from '@/lib/utils';

/** Where the tasks go, which ones, and whether they fit in my sprint. */
export function TemplateTasks({
  template,
  story: givenStory,
  project,
  onBusy,
  onBack,
  onDone,
}: {
  template: TaskTemplate;
  story?: WorkItem;
  project: string;
  onBusy: (busy: boolean) => void;
  onBack: () => void;
  onDone: () => void;
}) {
  const { api, settings } = useConnection();
  const organization = settings.organization;
  const queryClient = useQueryClient();
  const { currentUserAccount, isLoading: userLoading } = useCurrentUser();
  const { workItemTypes } = useProjectOptions({
    organization,
    project,
    loadPeople: false,
  });
  const taskType = findTaskType(workItemTypes);

  const { sprints, loading: sprintsLoading } = usePlanSprints(project);
  const storiesQuery = usePlanStories(
    project,
    sprints.map((sprint) => sprint.path ?? sprint.name),
    sprintsLoading,
  );
  const [storyId, setStoryId] = useState(givenStory?.id ?? null);
  const [pickedSprint, setPickedSprint] = useState<string | null>(null);
  /** Ticks the person changed, by position. */
  const [ticks, setTicks] = useState<Record<number, boolean>>({});
  /** The new item's number, by position. */
  const [created, setCreated] = useState<Record<number, number>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [progress, setProgress] = useState<{ done: number; of: number } | null>(null);

  const mine = (item: WorkItem) =>
    identityUniqueName(
      item.fields?.['System.AssignedTo'] as IdentityRef | undefined,
    ).toLowerCase() === currentUserAccount.toLowerCase();
  const found = storiesQuery.data ?? [];
  const stories = [
    ...(givenStory && !found.some(({ id }) => id === givenStory.id) ? [givenStory] : []),
    ...found.filter(mine),
    ...found.filter((item) => !mine(item)),
  ];
  const story = stories.find(({ id }) => id === storyId) ?? null;
  const started = Object.keys(created).length > 0;

  // The story's own sprint first: that is where its tasks usually go.
  const storySprint = story ? fieldString(story, 'System.IterationPath') : '';
  const sprintPath =
    pickedSprint ??
    (sprints.some(({ path }) => path === storySprint)
      ? storySprint
      : (sprints[0]?.path ?? storySprint));
  const sprint = sprints.find(({ path }) => path === sprintPath) ?? null;
  const room = useSprintRoom(project, sprint);

  const titles = useStoryTaskTitles(project, story?.id ?? null);
  const rows = template.tasks.map((task, index) => {
    const exists = titles.data?.some((title) => sameTitle(title, task.title)) ?? false;
    const id = created[index];
    return {
      ...task,
      index,
      id,
      exists: exists && !id,
      ticked: !id && (ticks[index] ?? !exists),
    };
  });
  const chosen = rows.filter((row) => row.ticked);
  const hours = taskHours(chosen);
  const over = room && !room.ended ? hours + room.planned - room.hours : 0;
  const checking = Boolean(story) && titles.isPending;
  const failed = Object.keys(errors).length;

  async function add() {
    if (!api || !story || !taskType || progress || checking || userLoading) return;
    onBusy(true);
    setErrors({});
    setProgress({ done: 0, of: chosen.length });
    let failures = 0;
    // One at a time, so they keep the template's order.
    for (const [position, row] of chosen.entries()) {
      try {
        const result = await api.createWorkItem({
          type: taskType.name,
          project,
          operations: buildNewTaskPatches({
            organization,
            story,
            type: taskType,
            title: row.title,
            hours: row.hours,
            assignee: currentUserAccount,
            sprint: sprintPath,
          }),
        });
        setCreated((all) => ({ ...all, [row.index]: result.data.id! }));
      } catch (error) {
        failures += 1;
        const reason =
          error instanceof Error ? error.message : 'Could not add this task.';
        setErrors((all) => ({ ...all, [row.index]: reason }));
        // What failed stays ticked, whatever is under the story by now.
        setTicks((all) => ({ ...all, [row.index]: true }));
      }
      setProgress({ done: position + 1, of: chosen.length });
    }
    void queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all });
    void queryClient.invalidateQueries({ queryKey: adoQueryKeys.dashboard.all });
    setProgress(null);
    onBusy(false);
    if (failures === 0) {
      toast.success(
        `Added ${tasksAndHours(chosen.length, hours)} to “${fieldString(story, 'System.Title')}”`,
      );
      onDone();
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="template-story">User Story</Label>
        <SearchableSelect
          id="template-story"
          label="User Story"
          value={story ? String(story.id) : ''}
          onChange={(value) => {
            setStoryId(Number(value) || null);
            setPickedSprint(null);
            setTicks({});
          }}
          options={stories.map((item) => ({
            value: String(item.id),
            label: fieldString(item, 'System.Title') || 'Untitled',
            description: [
              `#${item.id}`,
              mine(item)
                ? 'Yours'
                : identityDisplayName(item.fields?.['System.AssignedTo']) || 'Unassigned',
              iterationLabel(item),
            ].join(' · '),
          }))}
          placeholder={
            sprintsLoading || storiesQuery.isLoading ? 'Loading…' : 'Choose a User Story'
          }
          searchPlaceholder="Find a title or ID"
          emptyText="No open User Story matches"
          // Some tasks are under it already.
          disabled={progress !== null || started}
        />
        {storiesQuery.isError ? (
          <p role="alert" className="text-label text-destructive">
            Could not load the User Stories.{' '}
            <button
              type="button"
              className="touch-target underline"
              onClick={() => void storiesQuery.refetch()}
            >
              Try again
            </button>
          </p>
        ) : null}
      </div>

      {sprints.length > 0 ? (
        <fieldset disabled={progress !== null || started}>
          <legend className="text-label">Sprint</legend>
          <div className="flex flex-wrap gap-2 pt-2">
            {sprints.map(({ id, name, path = name }) => (
              <button
                key={id}
                type="button"
                aria-pressed={path === sprintPath}
                onClick={() => setPickedSprint(path)}
                className={cn(
                  'min-h-control min-w-0 flex-1 rounded-full px-4 py-2 text-label break-words transition-colors focus-visible:rounded-full disabled:opacity-60',
                  path === sprintPath
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground hover:bg-muted',
                )}
              >
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="space-y-2">
        <h3 className="text-label">Tasks for you</h3>
        <ul
          aria-label="Tasks"
          className="divide-y divide-border overflow-hidden rounded-xl border border-border"
        >
          {rows.map((row) => (
            <TemplateTaskRow
              key={row.index}
              {...row}
              error={errors[row.index]}
              disabled={progress !== null}
              onToggle={() => setTicks((all) => ({ ...all, [row.index]: !row.ticked }))}
            />
          ))}
        </ul>
        {titles.isError ? (
          <p className="text-meta text-muted-foreground">
            Could not check whether the story has these tasks already.
          </p>
        ) : null}
      </div>

      <div className="sticky bottom-0 -mx-panel -mb-panel space-y-3 border-t border-border bg-card px-panel pt-3 pb-5">
        <div role="status" className="text-meta">
          <p className="font-semibold tabular-nums">
            {tasksAndHours(chosen.length, hours)}
          </p>
          {room?.ended && sprint ? (
            <p className="text-muted-foreground">
              {sprint.name} has ended, and your team has no next sprint yet.
            </p>
          ) : room && sprint ? (
            <p className={over > 0 ? 'text-destructive' : 'text-muted-foreground'}>
              You have {formatHours(room.hours)} h in {sprint.name}
              {room.planned > 0 ? `, ${formatHours(room.planned)} h already planned` : ''}
              .{over > 0 ? ` That is ${formatHours(over)} h too much.` : ''}
            </p>
          ) : null}
          {workItemTypes.length > 0 && !taskType ? (
            <p className="text-destructive">This project has no Task type.</p>
          ) : null}
          {failed > 0 ? (
            <p className="font-semibold text-destructive">
              {failed} not added. The reason is next to each one.
            </p>
          ) : null}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            className="px-5"
            disabled={progress !== null}
            onClick={onBack}
          >
            Back
          </Button>
          <Button
            type="button"
            size="md"
            className="min-w-0 flex-1"
            disabled={
              !story || !taskType || chosen.length === 0 || checking || progress !== null
            }
            onClick={() => void add()}
          >
            {progress ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {progress
              ? `Adding ${Math.min(progress.done + 1, progress.of)} of ${progress.of}`
              : failed > 0
                ? 'Try again'
                : story
                  ? `Add ${chosen.length} task${chosen.length === 1 ? '' : 's'}`
                  : 'Choose a User Story'}
          </Button>
        </div>
      </div>
    </div>
  );
}
