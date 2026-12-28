'use client';

import { STORAGE_KEYS } from '@core/constants';
import { parseTaskTemplates } from '@core/domain';
import { storedList } from '@/hooks/stored-list';

/** My task templates on this device, in the order I made them. */
export const useTaskTemplates = storedList(
  STORAGE_KEYS.TASK_TEMPLATES,
  parseTaskTemplates,
);
