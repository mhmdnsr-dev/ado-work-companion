'use client';

import { fieldString } from '@core/domain';
import type { WorkItem } from '@core/types';
import { ActionSheet } from '@/features/work-items/action-sheet';
import { LogTimeForm } from '@/features/work-items/log-time-form';

export function LogTimeSheet({
  item,
  project,
  onClose,
}: {
  item: WorkItem;
  project: string;
  onClose: () => void;
}) {
  return (
    <ActionSheet
      title="Log time"
      subject={fieldString(item, 'System.Title')}
      onClose={onClose}
    >
      <LogTimeForm item={item} project={project} onSaved={onClose} />
    </ActionSheet>
  );
}
