import {
  fieldNumber,
  fieldString,
  identityDisplayName,
  nameInitials,
  workItemStateCategory,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon, CommentIcon, MoveIcon } from '@/components/icons';
import { SwipeRow } from '@/features/work-items/swipe-row';
import { HoursMeter } from '@/features/work-items/hours-meter';
import { Nudge } from '@/features/work-items/nudge';
import { TypeChip } from '@/features/work-items/type-chip';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { formatHours } from '@/features/work-items/work-item-visuals';

export interface BoardCardActions {
  onOpen: (id: number) => void;
  onComment: (id: number) => void;
  onMove: (id: number) => void;
  onLogTime: (id: number) => void;
}

/** One task on the board. Tap opens it; Move, or a swipe, changes its state. */
export function BoardCard({
  item,
  typeLookup,
  stateLookup,
  showOwner,
  mine,
  onOpen,
  onComment,
  onMove,
  onLogTime,
}: {
  item: WorkItem;
  typeLookup: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  /** Whose it is, when several people are on the board. */
  showOwner: boolean;
  /** Only my own cards get nudges: the rest aren't mine to chase. */
  mine: boolean;
} & BoardCardActions) {
  const id = item.id!;
  const type = fieldString(item, 'System.WorkItemType');
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const state = fieldString(item, 'System.State');
  const left = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
  // Nothing is left to follow on finished work, so its card stays quiet.
  const done = workItemStateCategory(item, stateLookup) === 'completed';
  const owner = identityDisplayName(item.fields?.['System.AssignedTo']);
  const second = hasHourFields(item)
    ? { label: 'Log time', icon: ClockIcon, run: () => onLogTime(id) }
    : { label: 'Comment', icon: CommentIcon, run: () => onComment(id) };

  return (
    <SwipeRow
      toRight={{ label: 'Move to', icon: MoveIcon, run: () => onMove(id) }}
      toLeft={second}
    >
      <button
        type="button"
        onClick={() => onOpen(id)}
        aria-label={[
          `Open ${type} ${id}: ${title}`,
          state,
          showOwner ? owner || 'Unassigned' : null,
          left == null ? null : `${formatHours(left)} hours left`,
        ]
          .filter(Boolean)
          .join(', ')}
        className="flex w-full items-start gap-2.5 px-4 pt-3 pb-1 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
      >
        <TypeChip type={type} typeLookup={typeLookup} small />
        <span className="min-w-0 flex-1 space-y-1.5">
          <span
            dir="auto"
            className="line-clamp-4 text-[0.9375rem] leading-5 font-semibold break-words"
          >
            {title}
          </span>
          {done ? null : <HoursMeter item={item} />}
        </span>
      </button>
      {mine ? (
        <Nudge
          item={item}
          stateLookup={stateLookup}
          onMove={() => onMove(id)}
          onLogTime={() => onLogTime(id)}
          onComment={() => onComment(id)}
          className="mx-3 mt-1.5 mb-1"
        />
      ) : null}
      <div className="flex items-center gap-2 ps-4 pe-2 pb-1.5 text-[0.8125rem]">
        <span className="min-w-0 flex-1 break-words text-muted-foreground">{state}</span>
        {left == null || (done && left === 0) ? null : (
          <span className="shrink-0 font-bold tabular-nums">{formatHours(left)} h</span>
        )}
        {showOwner ? (
          <span
            aria-hidden
            title={owner || 'Unassigned'}
            className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-[0.6875rem] font-bold"
          >
            {owner ? nameInitials(owner) : '?'}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => onMove(id)}
          aria-label={`Move ${type} ${id}: ${title}`}
          title="Move to"
          className="flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 font-bold text-action hover:bg-accent focus-visible:rounded-full xl:text-muted-foreground xl:hover:text-action"
        >
          <MoveIcon className="size-5" />
          {/* The columns of a wide board are too narrow for the word. */}
          <span className="xl:hidden">Move</span>
        </button>
      </div>
    </SwipeRow>
  );
}
