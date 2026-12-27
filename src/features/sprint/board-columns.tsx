import type { SprintProgressCategory } from '@core/domain';

export const COLUMN_LABELS: Record<SprintProgressCategory, string> = {
  proposed: 'To do',
  inProgress: 'In progress',
  resolved: 'Resolved',
  completed: 'Done',
};
