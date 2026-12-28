'use client';

import {
  ArrowLeft,
  ChevronDown,
  Copy,
  Ellipsis,
  ExternalLink,
  Pin,
  PinOff,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  fieldNumber,
  remainingHours,
  fieldString,
  identityDisplayName,
  MAX_PINS,
  workItemStateCategory,
  type WorkItemStateLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { CommentIcon, StoryIcon } from '@/components/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { FollowButton } from '@/features/work-items/follow-button';
import { StateDot } from '@/features/work-items/state-dot';
import { useSavedItems } from '@/features/work-items/use-saved-items';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { doneShare } from '@/features/work-items/hours-meter';
import { formatHours, noHoursText } from '@/features/work-items/work-item-visuals';

/** Back, the User Story the item belongs to, and rare actions. */
export function TaskHeader({
  item,
  story,
  adoUrl,
  onOpenItem,
  onBack,
  onClose,
  onDelete,
}: {
  item: WorkItem;
  story: WorkItem | null;
  adoUrl: string;
  onOpenItem: (id: number) => void;
  /** To the item this one was opened from. Missing on the first. */
  onBack?: () => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const type = fieldString(item, 'System.WorkItemType') || 'Work item';
  const storyType = story ? fieldString(story, 'System.WorkItemType') : '';
  const storyTitle = story ? fieldString(story, 'System.Title') || 'Untitled' : '';
  const { pinned, pin, unpin } = useSavedItems();
  const isPinned = pinned.includes(item.id!);

  function togglePin() {
    if (isPinned) {
      if (unpin(item.id!)) toast.success('Unpinned');
      else toast.error('Could not unpin it on this device.');
    } else if (pin(item.id!)) toast.success('Pinned to the top of Search');
    else
      toast.error(
        pinned.length >= MAX_PINS
          ? `You can pin ${MAX_PINS} items. Unpin one first.`
          : 'Could not save the pin on this device.',
      );
  }

  return (
    <header className="safe-top sticky top-0 z-raised bg-tone-soft [--icon-cut:var(--tone-soft)]">
      <div className="flex min-h-control-lg items-center gap-0.5 px-1.5">
        {onBack ? (
          <HeaderButton label="Back to the previous item" onClick={onBack}>
            <ArrowLeft className="size-5.5" aria-hidden />
          </HeaderButton>
        ) : (
          <HeaderButton label="Close work item" onClick={onClose}>
            <X className="size-5.5" aria-hidden />
          </HeaderButton>
        )}
        {story ? (
          <button
            type="button"
            onClick={() => onOpenItem(story.id!)}
            aria-label={`Open ${storyType}: ${storyTitle}`}
            className="flex min-h-control min-w-0 flex-1 items-center gap-2.5 text-left text-label"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-tone-deep text-on-fill">
              <StoryIcon className="size-4" />
            </span>
            <span dir="auto" className="min-w-0 flex-1 truncate">
              {storyTitle}
            </span>
            <CommentIcon className="size-5 shrink-0" />
            <span className="pe-1 tabular-nums">
              {fieldNumber(story, 'System.CommentCount') ?? 0}
            </span>
          </button>
        ) : (
          <p className="flex-1 text-label">
            {type} {item.id}
          </p>
        )}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <HeaderButton label="More actions">
              <Ellipsis className="size-5.5" aria-hidden />
            </HeaderButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56">
            <DropdownMenuItem className="min-h-control" onSelect={togglePin}>
              {isPinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
              {isPinned ? 'Unpin from Search' : 'Pin to Search'}
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-control">
              <a href={adoUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden /> Open in Azure DevOps
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-control"
              onSelect={() =>
                void navigator.clipboard.writeText(adoUrl).then(
                  () => toast.success('Link copied'),
                  () => toast.error('Could not copy the link'),
                )
              }
            >
              <Copy aria-hidden /> Copy link
            </DropdownMenuItem>
            {onBack ? (
              <DropdownMenuItem className="min-h-control" onSelect={onClose}>
                <X aria-hidden /> Close all items
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              className="min-h-control"
              onSelect={onDelete}
            >
              <Trash2 aria-hidden /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

/** What the item is, its state, and the hours left. */
export function TaskSummary({
  item,
  stateLookup,
  onChangeState,
}: {
  item: WorkItem;
  stateLookup?: WorkItemStateLookup;
  onChangeState: () => void;
}) {
  const type = fieldString(item, 'System.WorkItemType') || 'Work item';
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const state = fieldString(item, 'System.State');
  const owner = identityDisplayName(item.fields?.['System.AssignedTo']);
  const remaining = remainingHours(item);
  const estimate = fieldNumber(item, 'Microsoft.VSTS.Scheduling.OriginalEstimate');
  const logsHours = hasHourFields(item);
  const share = logsHours ? doneShare(item) : null;
  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <SheetTitle dir="auto" className="text-heading break-words">
          {title}
        </SheetTitle>
        <SheetDescription className="text-meta break-words text-foreground">
          {type} {item.id}
          {owner ? `, ${owner}` : ', unassigned'}
        </SheetDescription>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onChangeState}
          aria-label={`State: ${state}. Change`}
          className="flex h-control min-w-0 items-center gap-2 rounded-full bg-card ps-4 pe-3 text-label focus-visible:rounded-full"
        >
          <StateDot category={workItemStateCategory(item, stateLookup)} />
          <span className="truncate">{state}</span>
          <ChevronDown className="size-4 shrink-0" strokeWidth={2.5} aria-hidden />
        </button>
        <FollowButton id={item.id!} />
        {logsHours ? (
          <p className="ms-auto shrink-0 text-meta">
            {remaining == null ? (
              noHoursText(item)
            ) : (
              <>
                <span className="text-heading tabular-nums">
                  {formatHours(remaining)}
                </span>{' '}
                h left{estimate ? ` of ${formatHours(estimate)}` : ''}
              </>
            )}
          </p>
        ) : null}
      </div>
      {share != null ? (
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-card">
          <div
            data-slot="hours-fill"
            className="h-full rounded-full bg-tone-deep transition-[width] duration-slow ease-emphasized dark:bg-foreground/60"
            style={{ width: `${share}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

function HeaderButton({
  label,
  children,
  ...props
}: React.ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-control shrink-0 place-items-center rounded-full focus-visible:rounded-full"
      {...props}
    >
      {children}
    </button>
  );
}
