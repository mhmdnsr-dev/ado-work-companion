import {
  remainingHours,
  fieldString,
  identityDisplayName,
  workItemStateCategory,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { PersonAvatar } from '@/components/shared/person-avatar';
import { ClockIcon, CommentIcon, MoveIcon } from '@/components/icons';
import { SwipeRow } from '@/features/work-items/swipe-row';
import { HoursMeter } from '@/features/work-items/hours-meter';
import { Nudge } from '@/features/work-items/nudge';
import { StateLabel } from '@/features/work-items/state-label';
import { TypeGlyph } from '@/features/work-items/type-chip';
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
  const left = remainingHours(item);
  // Nothing is left to follow on finished work, so its card stays quiet.
  const category = workItemStateCategory(item, stateLookup);
  const done = category === 'completed';
  const owner = identityDisplayName(item.fields?.['System.AssignedTo']);
  const second = hasHourFields(item)
    ? { label: 'Log time', icon: ClockIcon, run: () => onLogTime(id) }
    : { label: 'Comment', icon: CommentIcon, run: () => onComment(id) };

  return (
    <SwipeRow
      toRight={{ label: 'Move to', icon: MoveIcon, run: () => onMove(id) }}
      toLeft={second}
      className="bg-muted"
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
        className="flex min-h-control w-full flex-col justify-center px-3.5 pt-2.5 pb-1 text-left transition-colors hover:bg-secondary focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
      >
        <span className="block space-y-1.5">
          <span dir="auto" className="line-clamp-4 text-item break-words">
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
      <div className="flex items-center gap-2 ps-3.5 pe-1.5 pb-1 text-meta">
        <TypeGlyph type={type} typeLookup={typeLookup} />
        <span className="flex min-w-0 flex-1 text-muted-foreground">
          <StateLabel state={state} category={category} />
        </span>
        {left == null || (done && left === 0) ? null : (
          <span className="shrink-0 font-semibold tabular-nums">
            {formatHours(left)} h
          </span>
        )}
        {showOwner ? (
          <PersonAvatar name={owner} size="sm" title={owner || 'Unassigned'} />
        ) : null}
        <button
          type="button"
          onClick={() => onMove(id)}
          aria-label={`Move ${type} ${id}: ${title}`}
          title="Move to"
          className="flex h-control min-w-control shrink-0 items-center justify-center gap-1.5 rounded-full text-muted-foreground hover:bg-accent hover:text-action focus-visible:rounded-full"
        >
          <MoveIcon className="size-5" />
        </button>
      </div>
    </SwipeRow>
  );
}
