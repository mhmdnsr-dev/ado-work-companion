'use client';

import { useState } from 'react';

import type { TaskTemplate } from '@core/domain';
import type { WorkItem } from '@core/types';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { TemplateEditor } from '@/features/templates/template-editor';
import { TemplateList } from '@/features/templates/template-list';
import { TemplateTasks } from '@/features/templates/template-tasks';
import { useBackLayer } from '@/hooks/use-back-layer';
import { ActionSheet } from '@/features/work-items/action-sheet';

type Step =
  | { name: 'list' }
  | { name: 'edit'; template: TaskTemplate | null }
  | { name: 'add'; template: TaskTemplate };

/** Task templates: pick or write one, then add its tasks to a User Story. */
export function TemplateSheet({
  story,
  project,
  onClose,
}: {
  /** Already chosen, when opened from a story. */
  story?: WorkItem;
  project: string;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>({ name: 'list' });
  /** Typed text not saved yet, or tasks being created: closing would lose track. */
  const [guard, setGuard] = useState<'unsaved' | 'busy' | null>(null);
  /** What to do once the person agrees to lose the text. */
  const [leaving, setLeaving] = useState<(() => void) | null>(null);

  function leave(next: () => void) {
    if (guard === 'busy') return;
    if (guard === 'unsaved') setLeaving(() => next);
    else next();
  }
  function go(next: Step) {
    setGuard(null);
    setStep(next);
  }

  // Back goes to the list first, like the arrow in the sheet.
  useBackLayer(step.name !== 'list', () => leave(() => go({ name: 'list' })));

  const heading = {
    list: {
      title: 'Task templates',
      subject: 'Tasks you create again and again, saved on this device.',
    },
    edit: {
      title: step.name === 'edit' && step.template ? 'Edit template' : 'New template',
      subject: 'One task per line. Hours go at the end, like “Write the tests 2h”.',
    },
    add: {
      title: 'Add tasks',
      subject: step.name === 'add' ? `From “${step.template.name}”` : '',
    },
  }[step.name];

  return (
    <>
      <ActionSheet {...heading} onClose={() => leave(onClose)}>
        {step.name === 'list' ? (
          <TemplateList
            onUse={(template) => go({ name: 'add', template })}
            onEdit={(template) => go({ name: 'edit', template })}
          />
        ) : step.name === 'edit' ? (
          <TemplateEditor
            template={step.template}
            project={project}
            onDirty={(dirty) => setGuard(dirty ? 'unsaved' : null)}
            onBack={() => leave(() => go({ name: 'list' }))}
            onDone={() => go({ name: 'list' })}
          />
        ) : (
          <TemplateTasks
            template={step.template}
            story={story}
            project={project}
            onBusy={(busy) => setGuard(busy ? 'busy' : null)}
            onBack={() => leave(() => go({ name: 'list' }))}
            onDone={onClose}
          />
        )}
      </ActionSheet>
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => !open && setLeaving(null)}
        title="Leave without saving?"
        description="The changes to this template will be lost."
        cancelLabel="Keep editing"
        confirmLabel="Leave"
        onConfirm={() => {
          setLeaving(null);
          leaving?.();
        }}
      />
    </>
  );
}
