'use client';

import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ListChecks, Loader2 } from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import {
  buildNewTaskPatches,
  fieldString,
  findTaskType,
  iterationLabel,
  parseHoursInput,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TemplateSheet } from '@/features/templates';
import { ActionSheet } from '@/features/work-items/action-sheet';
import { StateDot } from '@/features/work-items/state-dot';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { WorkItemCreateDialog } from '@/features/work-items/work-item-create-dialog';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { useCurrentUser } from '@/hooks';

interface AddedTask {
  id: number;
  title: string;
  hours: number | null;
}

/**
 * Adds tasks to one User Story, one after another: type, Enter, type the next.
 * What was typed stays until Azure DevOps has saved it.
 */
export function QuickAddSheet({
  story,
  project,
  onClose,
}: {
  story: WorkItem;
  project: string;
  onClose: () => void;
}) {
  const { api, settings } = useConnection();
  const organization = settings.organization;
  const queryClient = useQueryClient();
  const { currentUserAccount, isLoading: userLoading } = useCurrentUser();
  const titleRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [hours, setHours] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState<AddedTask[]>([]);
  const [fullForm, setFullForm] = useState(false);
  const [fromTemplate, setFromTemplate] = useState(false);
  const options = useProjectOptions({ organization, project, loadPeople: fullForm });

  const taskType = findTaskType(options.workItemTypes);
  const noTaskType = options.workItemTypes.length > 0 && !taskType;
  const parsed = hours.trim() ? parseHoursInput(hours) : null;
  const hoursError = parsed?.kind === 'invalid' ? parsed.message : '';
  const amount = parsed?.kind === 'valid' ? parsed.hours : null;
  const sprint = iterationLabel(story);

  /** The story's lists and numbers are on several screens. */
  function refresh() {
    void queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all });
    void queryClient.invalidateQueries({ queryKey: adoQueryKeys.dashboard.all });
  }

  async function add() {
    const name = title.trim();
    if (!api || !taskType || !name || hoursError || saving || userLoading) return;
    setSaving(true);
    setError('');
    try {
      const created = await api.createWorkItem({
        type: taskType.name,
        project,
        operations: buildNewTaskPatches({
          organization,
          story,
          type: taskType,
          title: name,
          hours: amount,
          assignee: currentUserAccount,
        }),
      });
      setAdded((list) => [{ id: created.data.id!, title: name, hours: amount }, ...list]);
      setTitle('');
      setHours('');
      refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add the task.');
    } finally {
      setSaving(false);
      titleRef.current?.focus();
    }
  }

  if (fromTemplate)
    return <TemplateSheet story={story} project={project} onClose={onClose} />;

  if (fullForm)
    return (
      <WorkItemCreateDialog
        open
        onOpenChange={(open) => !open && onClose()}
        project={project}
        people={options.people}
        iterations={options.iterationOptions}
        workItemTypes={options.workItemTypes.map((type) => type.name)}
        defaultIterationPath={fieldString(story, 'System.IterationPath')}
        initial={{
          title,
          estimate: amount == null ? '' : String(amount),
          areaPath: fieldString(story, 'System.AreaPath'),
          parentId: story.id!,
        }}
        onCreated={() => {
          refresh();
          onClose();
        }}
      />
    );

  return (
    <ActionSheet
      title="Add tasks"
      subject={fieldString(story, 'System.Title')}
      onClose={onClose}
      unsaved={!saving && Boolean(title.trim() || hours.trim())}
      initialFocus={titleRef}
    >
      <form
        aria-label="Add a task"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void add();
        }}
      >
        <div className="flex gap-2">
          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="quick-add-title">Title</Label>
            <Input
              id="quick-add-title"
              ref={titleRef}
              value={title}
              dir="auto"
              autoComplete="off"
              enterKeyHint="done"
              maxLength={255}
              placeholder="What needs to be done?"
              // Not disabled while saving: that would close the phone's keyboard.
              readOnly={saving}
              onChange={(event) => setTitle(event.target.value)}
              className="h-control-md"
            />
          </div>
          <div className="w-20 shrink-0 space-y-2">
            <Label htmlFor="quick-add-hours">Hours</Label>
            <Input
              id="quick-add-hours"
              value={hours}
              inputMode="decimal"
              autoComplete="off"
              enterKeyHint="done"
              placeholder="–"
              readOnly={saving}
              aria-invalid={Boolean(hoursError)}
              aria-describedby={hoursError ? 'quick-add-hours-error' : undefined}
              onChange={(event) => setHours(event.target.value)}
              className="h-control-md text-center font-semibold tabular-nums"
            />
          </div>
        </div>
        {hoursError ? (
          <p
            id="quick-add-hours-error"
            role="alert"
            className="text-label text-destructive"
          >
            {hoursError}
          </p>
        ) : null}
        {error || noTaskType ? (
          <p role="alert" className="text-label break-words text-destructive">
            {noTaskType
              ? 'This project has no Task type. Pick another in the full form.'
              : `Not added. ${error}`}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={!title.trim() || !taskType || Boolean(hoursError) || saving}
        >
          {saving ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
          Add task
        </Button>
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-meta break-words text-muted-foreground">
            Assigned to you{sprint ? `, in ${sprint}` : ''}
          </p>
          <Button
            type="button"
            variant="ghost"
            className="-me-3 font-semibold text-action"
            disabled={saving}
            onClick={() => setFullForm(true)}
          >
            More fields
          </Button>
        </div>
      </form>

      <Button
        type="button"
        variant="outline"
        size="md"
        className="mt-3 w-full"
        disabled={saving}
        onClick={() => setFromTemplate(true)}
      >
        <ListChecks className="size-4.5" aria-hidden />
        Use a template
      </Button>

      <div aria-live="polite">
        {added.length > 0 ? (
          <section aria-label="Added" className="mt-2 border-t border-border pt-3">
            <h3 className="text-label">Added {added.length}</h3>
            <ul>
              {added.map((task) => (
                <li
                  key={task.id}
                  className="flex min-h-10 items-center gap-2.5 text-meta"
                >
                  <StateDot category="completed" />
                  <span dir="auto" className="min-w-0 flex-1 truncate">
                    {task.title}
                  </span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    #{task.id}
                    {task.hours == null ? '' : ` · ${formatHours(task.hours)} h`}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </ActionSheet>
  );
}
