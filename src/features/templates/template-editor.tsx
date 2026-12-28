'use client';

import { useState } from 'react';
import { Copy, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import {
  buildWorkItemsListWiql,
  findTaskType,
  formatTaskLines,
  MAX_TEMPLATE_TASKS,
  parseTaskLines,
  sameTitle,
  taskHours,
  tasksFromItems,
  type TaskTemplate,
} from '@core/domain';
import { useConnection } from '@/components/providers';
import { SearchableSelect } from '@/components/shared/searchable-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { tasksAndHours } from '@/features/templates/template-list';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { useTaskTemplates } from '@/hooks';

/**
 * A template as plain text: quick to type on a phone, and copying or pasting
 * it is all it takes to share one.
 */
export function TemplateEditor({
  template,
  project,
  onDirty,
  onBack,
  onDone,
}: {
  template: TaskTemplate | null;
  project: string;
  onDirty: (dirty: boolean) => void;
  onBack: () => void;
  onDone: () => void;
}) {
  const { api, settings } = useConnection();
  const options = useProjectOptions({
    organization: settings.organization,
    project,
    loadPeople: false,
  });
  const [, changeTemplates] = useTaskTemplates();
  const before = {
    name: template?.name ?? '',
    text: formatTaskLines(template?.tasks ?? []),
  };
  const [id] = useState(() => template?.id ?? `t${Date.now()}`);
  const [name, setName] = useState(before.name);
  const [text, setText] = useState(before.text);
  const [copying, setCopying] = useState(false);
  const tasks = parseTaskLines(text);
  const tooMany = tasks.length > MAX_TEMPLATE_TASKS;

  function edit(next: { name?: string; text?: string }) {
    const draft = { name, text, ...next };
    setName(draft.name);
    setText(draft.text);
    onDirty(draft.name !== before.name || draft.text !== before.text);
  }

  async function addFromSprint(iterationPath: string) {
    if (!api || copying) return;
    setCopying(true);
    try {
      const found = await api.queryByWiql({
        query: buildWorkItemsListWiql({
          project,
          assignedTo: '@Me',
          stateScope: 'all',
          workItemType: findTaskType(options.workItemTypes)?.name ?? 'Task',
          iterationPath,
        }),
        top: 200,
        project,
      });
      const ids = (found.data.workItems ?? []).map(({ id }) => id);
      const mine = tasksFromItems(await fetchWorkItemsByIds(api, project, ids));
      const added = mine.filter(
        ({ title }) => !tasks.some((task) => sameTitle(task.title, title)),
      );
      if (added.length === 0) {
        toast.info(
          mine.length === 0
            ? 'You had no tasks in that sprint.'
            : 'Those tasks are all in the list already.',
        );
        return;
      }
      edit({ text: [text.trim(), formatTaskLines(added)].filter(Boolean).join('\n') });
      toast.success(`Added ${added.length}. Remove the ones you don’t need.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load your tasks.');
    } finally {
      setCopying(false);
    }
  }

  function save() {
    if (!name.trim() || tasks.length === 0 || tooMany) return;
    const saved: TaskTemplate = {
      id,
      name: name.trim(),
      tasks,
    };
    const done = changeTemplates((all) =>
      all.some((other) => other.id === id)
        ? all.map((other) => (other.id === id ? saved : other))
        : [...all, saved],
    );
    if (done) onDone();
    else toast.error('This browser could not save the template.');
  }

  function remove(target: TaskTemplate) {
    let position = 0;
    const done = changeTemplates((all) => {
      position = all.findIndex(({ id }) => id === target.id);
      return all.filter(({ id }) => id !== target.id);
    });
    if (!done) return void toast.error('This browser could not delete the template.');
    toast.success(`Deleted “${target.name}”`, {
      action: {
        label: 'Undo',
        onClick: () =>
          changeTemplates((all) => all.toSpliced(Math.max(0, position), 0, target)),
      },
    });
    onDone();
  }

  return (
    <form
      aria-label="Template"
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="template-name">Name</Label>
        <Input
          id="template-name"
          value={name}
          dir="auto"
          autoComplete="off"
          maxLength={80}
          placeholder="New screen"
          onChange={(event) => edit({ name: event.target.value })}
          className="h-control-md"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="template-tasks">Tasks</Label>
        <Textarea
          id="template-tasks"
          value={text}
          dir="auto"
          placeholder={'Build the screen 6h\nWrite the tests 2h\nCode review 1h'}
          aria-describedby="template-count"
          aria-invalid={tooMany}
          onChange={(event) => edit({ text: event.target.value })}
          className="min-h-36"
        />
        <div className="flex min-h-control items-center justify-between gap-2">
          <p
            id="template-count"
            role="status"
            className={
              tooMany
                ? 'text-label text-destructive'
                : 'text-meta text-muted-foreground tabular-nums'
            }
          >
            {tooMany
              ? `${tasks.length} tasks. The most is ${MAX_TEMPLATE_TASKS}.`
              : tasksAndHours(tasks.length, taskHours(tasks))}
          </p>
          {tasks.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              className="-me-3 text-action"
              onClick={() =>
                void navigator.clipboard.writeText(formatTaskLines(tasks)).then(
                  () => toast.success('Copied. Anyone can paste it into a template.'),
                  () => toast.error('Could not copy. Select the text instead.'),
                )
              }
            >
              <Copy className="size-4" aria-hidden />
              Copy text
            </Button>
          ) : null}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="template-sprint">Add my tasks from a sprint</Label>
        <SearchableSelect
          id="template-sprint"
          label="Add my tasks from a sprint"
          value=""
          onChange={(path) => path && void addFromSprint(path)}
          options={options.iterationOptions}
          placeholder={copying ? 'Loading your tasks…' : 'Choose a sprint'}
          searchPlaceholder="Find a sprint"
          disabled={copying || options.iterationsLoading}
        />
      </div>

      {template ? (
        <Button
          type="button"
          variant="ghost"
          className="-ms-3 text-destructive"
          onClick={() => remove(template)}
        >
          Delete template
        </Button>
      ) : null}
      <div className="sticky bottom-0 -mx-panel -mb-panel flex gap-2 bg-card px-panel pt-2 pb-5">
        <Button
          type="button"
          variant="outline"
          size="md"
          className="px-5"
          onClick={onBack}
        >
          Back
        </Button>
        <Button
          type="submit"
          size="md"
          className="flex-1"
          disabled={!name.trim() || tasks.length === 0 || tooMany || copying}
        >
          {copying ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Save template
        </Button>
      </div>
    </form>
  );
}
