import { fieldString, identityDisplayName } from '@core/domain';
import type { WorkItem } from '@core/types';

/** Search shows everyone's items, so its rows name the ID and the owner. */
export const searchRowMeta = (item: WorkItem): string[] => [
  String(item.id),
  fieldString(item, 'System.State'),
  identityDisplayName(item.fields?.['System.AssignedTo']) || 'Unassigned',
];
