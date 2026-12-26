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
} from 'lucide-react';
import { toast } from 'sonner';

import { fieldNumber, fieldString, identityDisplayName, MAX_PINS } from '@core/domain';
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
import { HoursMeter } from '@/features/work-items/hours-meter';
import { useSavedItems } from '@/features/work-items/use-saved-items';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { formatHours } from '@/features/work-items/work-item-visuals';

/** Back, the User Story the item belongs to, and rare actions. */
export function TaskHeader({
  item,
  story,
  adoUrl,
  onOpenItem,
  onClose,
  onDelete,
}: {
  item: WorkItem;
  story: WorkItem | null;
  adoUrl: string;
  onOpenItem: (id: number) => void;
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
    <header className="safe-top sticky top-0 z-10 bg-story text-story-foreground [--icon-cut:var(--story)] [&_:focus-visible]:ring-offset-story">
      <div className="flex min-h-13 items-center gap-0.5 px-1.5">
        <HeaderButton label="Close work item" onClick={onClose}>
          <ArrowLeft className="size-5.5" aria-hidden />
        </HeaderButton>
        {story ? (
          <button
            type="button"
            onClick={() => onOpenItem(story.id!)}
            aria-label={`Open ${storyType}: ${storyTitle}`}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left text-sm font-bold"
          >
            <StoryIcon className="size-[18px] shrink-0" />
            <span dir="auto" className="min-w-0 flex-1 truncate">
              {storyTitle}
            </span>
            <CommentIcon className="size-5 shrink-0" />
            <span className="pe-1 tabular-nums">
              {fieldNumber(story, 'System.CommentCount') ?? 0}
            </span>
          </button>
        ) : (
          <p className="flex-1 text-sm font-bold">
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
            <DropdownMenuItem className="min-h-11" onSelect={togglePin}>
              {isPinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
              {isPinned ? 'Unpin from Search' : 'Pin to Search'}
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-11">
              <a href={adoUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden /> Open in Azure DevOps
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-11"
              onSelect={() =>
                void navigator.clipboard.writeText(adoUrl).then(
                  () => toast.success('Link copied'),
                  () => toast.error('Could not copy the link'),
                )
              }
            >
              <Copy aria-hidden /> Copy link
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              className="min-h-11"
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
  onChangeState,
}: {
  item: WorkItem;
  onChangeState: () => void;
}) {
  const type = fieldString(item, 'System.WorkItemType') || 'Work item';
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const state = fieldString(item, 'System.State');
  const owner = identityDisplayName(item.fields?.['System.AssignedTo']);
  const remaining = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
  const estimate = fieldNumber(item, 'Microsoft.VSTS.Scheduling.OriginalEstimate');
  const logsHours = hasHourFields(item);
  return (
    <div
      className={`space-y-3 bg-primary px-4 pt-3.5 text-primary-foreground [&_:focus-visible]:ring-primary-foreground [&_:focus-visible]:ring-offset-primary ${logsHours ? 'pb-11' : 'pb-4'}`}
    >
      <SheetTitle
        dir="auto"
        className="text-xl leading-6.5 font-bold break-words text-primary-foreground"
      >
        {title}
      </SheetTitle>
      <div className="flex items-center justify-between gap-3">
        <SheetDescription className="min-w-0 text-sm break-words text-primary-foreground">
          {type} {item.id}
          {owner ? `, ${owner}` : ', unassigned'}
        </SheetDescription>
        <FollowButton id={item.id!} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onChangeState}
          aria-label={`State: ${state}. Change`}
          className="flex h-11 min-w-0 items-center gap-1.5 rounded-full bg-primary-soft ps-4 pe-3 text-sm font-bold focus-visible:rounded-full"
        >
          <span className="truncate">{state}</span>
          <ChevronDown className="size-4 shrink-0" strokeWidth={2.5} aria-hidden />
        </button>
        {logsHours ? (
          <p className="shrink-0 text-sm font-semibold">
            {remaining == null ? (
              'No estimate'
            ) : (
              <>
                <span className="text-2xl font-extrabold tabular-nums">
                  {formatHours(remaining)}
                </span>{' '}
                h left{estimate ? ` of ${formatHours(estimate)}` : ''}
              </>
            )}
          </p>
        ) : null}
      </div>
      {logsHours ? <HoursMeter item={item} onPrimary /> : null}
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
      className="grid size-11 shrink-0 place-items-center rounded-full focus-visible:rounded-full"
      {...props}
    >
      {children}
    </button>
  );
}
