import { formatHours } from '@/features/work-items/work-item-visuals';

/** The space doesn't break, so "h" never starts a line. */
export const hoursText = (hours: number) => `${formatHours(hours)}\u00a0h`;

/** "1 item is", "3 items are". */
export const counted = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;
