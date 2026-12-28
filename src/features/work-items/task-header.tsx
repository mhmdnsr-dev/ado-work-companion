'use client';

import {
  ArrowLeft,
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
  fieldString,
  identityDisplayName,
  MAX_PINS,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { StoryMark } from '@/components/shared/story-mark';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SheetDescription } from '@/components/ui/sheet';
import { FollowButton } from '@/features/work-items/follow-button';
import { TypeGlyph } from '@/features/work-items/type-chip';
import { useSavedItems } from '@/features/work-items/use-saved-items';

/** Back, which item this is and whose, Follow, and rare actions. */
export function TaskHeader({
  item,
  color,
  typeLookup,
  adoUrl,
  onBack,
  onClose,
  onDelete,
}: {
  item: WorkItem;
  typeLookup?: WorkItemTypeLookup;
  adoUrl: string;
  /** A story's own colour, from `useStoryColors`. */
  color?: number;
  /** To the item this one was opened from. Missing on the first. */
  onBack?: () => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const type = fieldString(item, 'System.WorkItemType') || 'Work item';
  const owner = identityDisplayName(item.fields?.['System.AssignedTo']);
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
    <header className="safe-top sticky top-0 z-raised bg-background">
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
        <SheetDescription className="flex min-w-0 flex-1 items-center gap-2 text-foreground">
          {type.trim().toLowerCase() === 'user story' ? (
            <StoryMark color={color} />
          ) : (
            <TypeGlyph type={type} typeLookup={typeLookup} className="size-5.5" />
          )}
          <span className="min-w-0">
            <span className="app-bar-text block truncate text-label">
              {type} {item.id}
              <span className="sr-only">, </span>
            </span>
            <span className="bar-text block truncate text-muted-foreground">
              {owner || 'Unassigned'}
            </span>
          </span>
        </SheetDescription>
        <FollowButton id={item.id!} className="app-bar-text" />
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
