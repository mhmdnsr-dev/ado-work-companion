import type { JsonPatchOperation, WorkItem } from '../types/work-items';
import { fieldNumber, remainingHours } from './work-item-fields';

const REMAINING_WORK = 'Microsoft.VSTS.Scheduling.RemainingWork';
const COMPLETED_WORK = 'Microsoft.VSTS.Scheduling.CompletedWork';
const ORIGINAL_ESTIMATE = 'Microsoft.VSTS.Scheduling.OriginalEstimate';

/** Hours rounded to two decimals, as ADO stores them (0.25, 1.5). */
function roundHours(hours: number): number {
  return Math.round(hours * 100) / 100;
}

/**
 * "I spent N hours on this": moves hours from Remaining to Completed in one
 * patch. Remaining never goes below zero.
 */
export function buildLogWorkPatches(
  item: WorkItem,
  hours: number,
): { operations: JsonPatchOperation[]; remaining: number; completed: number } {
  const remaining = roundHours(
    Math.max(0, (fieldNumber(item, REMAINING_WORK) ?? 0) - hours),
  );
  const completed = roundHours((fieldNumber(item, COMPLETED_WORK) ?? 0) + hours);
  return {
    remaining,
    completed,
    operations: [
      { op: 'add', path: `/fields/${REMAINING_WORK}`, value: remaining },
      { op: 'add', path: `/fields/${COMPLETED_WORK}`, value: completed },
    ],
  };
}

/** More than this in one log is almost always a typo ("25" for "2.5"). */
export const MAX_LOG_HOURS = 40;

export type HoursInput =
  | { kind: 'empty' }
  | { kind: 'invalid'; message: string }
  | { kind: 'valid'; hours: number };

/** Parses typed hours ("2.5", "2,5"), rounded to two decimals as ADO stores them. */
export function parseHoursInput(text: string): HoursInput {
  const trimmed = text.trim();
  if (!trimmed) return { kind: 'empty' };
  const value = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(value))
    return { kind: 'invalid', message: 'Enter a number of hours.' };
  if (value <= 0) return { kind: 'invalid', message: 'Enter more than 0 hours.' };
  if (value > MAX_LOG_HOURS) {
    return {
      kind: 'invalid',
      message: `That’s more than ${MAX_LOG_HOURS}h. Check the amount.`,
    };
  }
  return { kind: 'valid', hours: roundHours(value) };
}

export interface LogWorkPlan {
  operations: JsonPatchOperation[];
  remainingBefore: number;
  remaining: number;
  completed: number;
  /** True when the log uses up all remaining hours (Remaining would be 0). */
  clearsRemaining: boolean;
  /** Hours logged beyond what was remaining. Allowed: estimates are guesses. */
  overRemaining: number;
  /** Hours Completed goes past the Original Estimate, when one is set. */
  overEstimate: number;
  originalEstimate: number | null;
  /** Hours past what was left, to warn about. 0 for an item nobody planned hours on. */
  over: number;
}

/**
 * Plans one "log work" save. Over-runs are allowed and reported, never
 * blocked. When the log clears Remaining, `remainingAfter` lets the user say
 * how much is still left, in the same patch.
 */
export function planLogWork(
  item: WorkItem,
  hours: number,
  remainingAfter?: number,
): LogWorkPlan {
  const remainingBefore = fieldNumber(item, REMAINING_WORK) ?? 0;
  const originalEstimate = fieldNumber(item, ORIGINAL_ESTIMATE);
  const clearsRemaining = hours >= remainingBefore;
  const remaining = roundHours(
    clearsRemaining && remainingAfter != null
      ? Math.max(0, remainingAfter)
      : Math.max(0, remainingBefore - hours),
  );
  const completed = roundHours((fieldNumber(item, COMPLETED_WORK) ?? 0) + hours);
  // Empty stays empty: Azure DevOps keeps it that way on closed items.
  const keepsEmpty = fieldNumber(item, REMAINING_WORK) == null && remaining === 0;
  const overRemaining = roundHours(Math.max(0, hours - remainingBefore));
  const overEstimate =
    originalEstimate != null && originalEstimate > 0
      ? roundHours(Math.max(0, completed - originalEstimate))
      : 0;
  return {
    remainingBefore,
    remaining,
    completed,
    clearsRemaining,
    overRemaining,
    overEstimate,
    originalEstimate,
    over: remainingHours(item) != null ? overRemaining : 0,
    operations: [
      ...(keepsEmpty
        ? []
        : [
            {
              op: 'add' as const,
              path: `/fields/${REMAINING_WORK}`,
              value: remaining,
            },
          ]),
      { op: 'add', path: `/fields/${COMPLETED_WORK}`, value: completed },
    ],
  };
}

/** Puts the hour fields that the log changed back to what `before` held. */
export function buildUndoLogPatches(
  before: WorkItem,
  after: WorkItem,
): JsonPatchOperation[] {
  const changed = [REMAINING_WORK, COMPLETED_WORK].filter(
    (field) => fieldNumber(before, field) !== fieldNumber(after, field),
  );
  return changed.map((field) => {
    const value = fieldNumber(before, field);
    return value == null
      ? { op: 'remove', path: `/fields/${field}` }
      : { op: 'add', path: `/fields/${field}`, value };
  });
}

/** Sets Remaining Work directly (negative values clamp to zero). */
export function buildRemainingWorkPatch(hours: number): JsonPatchOperation[] {
  return [
    {
      op: 'add',
      path: `/fields/${REMAINING_WORK}`,
      value: roundHours(Math.max(0, hours)),
    },
  ];
}
