'use client';

import { ChevronRight, Pencil, Plus } from 'lucide-react';

import { taskHours, type TaskTemplate } from '@core/domain';
import { Button } from '@/components/ui/button';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { useTaskTemplates } from '@/hooks';

export const tasksAndHours = (count: number, hours: number) =>
  `${count} task${count === 1 ? '' : 's'}${hours > 0 ? `, ${formatHours(hours)} h` : ''}`;

export function TemplateList({
  onUse,
  onEdit,
}: {
  onUse: (template: TaskTemplate) => void;
  /** Null for a new one. */
  onEdit: (template: TaskTemplate | null) => void;
}) {
  const [templates] = useTaskTemplates();

  return (
    <div className="space-y-4">
      {templates.length === 0 ? (
        <p className="text-muted-foreground">
          Do your stories often need the same tasks, such as build, test and review? Save
          them once. Next time, add them all to a User Story in one go.
        </p>
      ) : (
        <ul
          aria-label="Templates"
          className="divide-y divide-border overflow-hidden rounded-xl border border-border"
        >
          {templates.map((template) => (
            <li key={template.id} className="flex items-center">
              <button
                type="button"
                onClick={() => onUse(template)}
                className="flex min-h-15 min-w-0 flex-1 items-center gap-2 py-2.5 ps-4 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
              >
                <span className="min-w-0 flex-1">
                  <span dir="auto" className="line-clamp-2 font-semibold break-words">
                    {template.name}
                  </span>{' '}
                  <span className="block text-meta text-muted-foreground tabular-nums">
                    {tasksAndHours(template.tasks.length, taskHours(template.tasks))}
                  </span>
                </span>
                <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
              </button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Edit ${template.name}`}
                className="mx-1 size-11 shrink-0 text-muted-foreground"
                onClick={() => onEdit(template)}
              >
                <Pencil className="size-4.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button
        type="button"
        variant={templates.length === 0 ? 'default' : 'outline'}
        className="h-12 w-full"
        onClick={() => onEdit(null)}
      >
        <Plus className="size-4" aria-hidden />
        New template
      </Button>
    </div>
  );
}
