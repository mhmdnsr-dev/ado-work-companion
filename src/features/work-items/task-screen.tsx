'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronDown,
  Copy,
  Ellipsis,
  ExternalLink,
  Loader2,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import {
  fieldNumber,
  fieldString,
  identityDisplayName,
  listWorkItemAttachments,
  workItemLongTexts,
} from '@core/domain';
import { WorkItemConflictError, type IdentityRef, type WorkItem } from '@core/types';
import { CommentIcon, StoryIcon } from '@/components/icons';
import { useConnection } from '@/components/providers';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import type { SearchableSelectOption } from '@/components/shared/searchable-select';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { WorkItemAttachmentsPanel } from '@/features/attachments';
import {
  CommentComposer,
  type CommentTarget,
} from '@/features/work-items/comment-composer';
import { CommentThread } from '@/features/work-items/comment-thread';
import { DetailsForm } from '@/features/work-items/details-form';
import { Disclosure } from '@/features/work-items/disclosure';
import { HistoryList } from '@/features/work-items/history-list';
import { LinkedItems, linkedItems } from '@/features/work-items/linked-items';
import { LogTimeForm } from '@/features/work-items/log-time-form';
import { RichText } from '@/features/work-items/rich-text';
import { StateSheet } from '@/features/work-items/state-sheet';
import { useWorkItemForm } from '@/features/work-items/use-work-item-form';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { formatHours } from '@/features/work-items/work-item-visuals';

/** "this task", but "this User Story": only one-word types read as plain nouns. */
function typeNoun(type: string): string {
  return type.includes(' ') ? type : type.toLowerCase();
}

/** One work item: what it is, its state and hours, the conversation, then the rest. */
export function TaskScreen({
  item,
  story,
  project,
  people,
  iterations,
  initialTarget,
  focusComments,
  onChanged,
  onOpenItem,
  onClose,
  onDeleted,
  onDirtyChange,
}: {
  item: WorkItem;
  /** The direct parent, once loaded and readable. */
  story: WorkItem | null;
  project: string;
  people: IdentityRef[];
  iterations: SearchableSelectOption[];
  initialTarget: CommentTarget;
  focusComments: boolean;
  onChanged: () => void;
  onOpenItem: (id: number) => void;
  onClose: () => void;
  /** Closes right away: there is nothing left to save. */
  onDeleted: () => void;
  /** Must be stable. True while details are edited and not saved. */
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { api, settings } = useConnection();
  const organization = settings.organization;
  const queryClient = useQueryClient();
  const [target, setTarget] = useState<CommentTarget>(initialTarget);
  const [stateOpen, setStateOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = useWorkItemForm(item, organization);

  const dirty = form.dirty;
  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);

  const commentsRef = useRef<HTMLElement>(null);
  const showComments = () => commentsRef.current?.scrollIntoView({ block: 'start' });
  useEffect(() => {
    if (focusComments) commentsRef.current?.scrollIntoView({ block: 'start' });
  }, [focusComments]);

  const id = item.id!;
  const type = fieldString(item, 'System.WorkItemType') || 'Work item';
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const state = fieldString(item, 'System.State');
  const owner = identityDisplayName(item.fields?.['System.AssignedTo']);
  const remaining = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
  const estimate = fieldNumber(item, 'Microsoft.VSTS.Scheduling.OriginalEstimate');
  const logsHours = hasHourFields(item);
  const storyType = story ? fieldString(story, 'System.WorkItemType') : '';
  const storyTitle = story ? fieldString(story, 'System.Title') || 'Untitled' : '';
  const toStory = target === 'story' && story?.id != null;
  const threadId = toStory ? story.id! : id;
  const links = linkedItems(item);
  const attachmentCount = listWorkItemAttachments(item.relations).length;
  const adoUrl = `https://dev.azure.com/${encodeURIComponent(organization)}/${encodeURIComponent(project)}/_workitems/edit/${id}`;

  async function refresh() {
    await Promise.all(
      [
        adoQueryKeys.workItems.detail(organization, id),
        adoQueryKeys.workItems.revisions(organization, id),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
    onChanged();
  }

  async function saveDetails() {
    if (!api) return;
    if (!form.values.title.trim()) {
      toast.error('A title is required.');
      return;
    }
    if (form.links.linkedIds.length > 0 && !form.links.linkType) {
      toast.error('Choose a link type for the linked work items.');
      return;
    }
    const operations = form.operations();
    if (operations.length === 0) {
      form.discard();
      return;
    }
    setBusy(true);
    try {
      await api.updateWorkItemFrom({ base: form.base, project, operations });
      await refresh();
      form.discard();
      toast.success(`Saved #${id}`);
    } catch (error) {
      if (error instanceof WorkItemConflictError) {
        const latest = await api.getWorkItem({ id, project }).catch(() => null);
        if (latest) form.rebase(latest.data);
        await refresh();
        toast.error(error.message, {
          description:
            'Your edits are still here. Save again to replace the newer values, or discard yours.',
        });
        return;
      }
      toast.error(error instanceof Error ? error.message : 'Could not save changes');
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem() {
    if (!api) return;
    setBusy(true);
    try {
      await api.deleteWorkItem({ id, project, destroy: false });
      toast.success(`Moved #${id} to the recycle bin`);
      onDeleted();
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the item');
      setBusy(false);
    }
  }

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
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
                {type} {id}
              </p>
            )}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <HeaderButton label="More actions">
                  <Ellipsis className="size-5.5" aria-hidden />
                </HeaderButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-56">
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
                  onSelect={() => setConfirmDelete(true)}
                >
                  <Trash2 aria-hidden /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div
          className={`space-y-3 bg-primary px-4 pt-3.5 text-primary-foreground [&_:focus-visible]:ring-primary-foreground [&_:focus-visible]:ring-offset-primary ${logsHours ? 'pb-11' : 'pb-4'}`}
        >
          <SheetTitle
            dir="auto"
            className="text-xl leading-6.5 font-bold break-words text-primary-foreground"
          >
            {title}
          </SheetTitle>
          <SheetDescription className="text-sm text-primary-foreground">
            {type} {id}
            {owner ? `, ${owner}` : ', unassigned'}
          </SheetDescription>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStateOpen(true)}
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
        </div>

        <div className="space-y-4 px-3.5 pb-5">
          {logsHours ? (
            <div className="relative -mt-8 rounded-[1.625rem] bg-card p-4">
              <LogTimeForm item={item} project={project} onUpdated={refresh} />
            </div>
          ) : (
            <div className="h-0" />
          )}

          {workItemLongTexts(item).map(({ label, html }) => (
            <section key={label} aria-label={label} className="rounded-xl bg-card p-4">
              <h3 className="mb-1.5 font-bold">{label}</h3>
              <RichText
                html={html}
                organization={organization}
                clampClassName="max-h-44"
                className="text-[0.9375rem] leading-5.5"
              />
            </section>
          ))}

          {links.children.length > 0 ? (
            <section aria-label="Child items" className="rounded-xl bg-card px-4 pt-3.5">
              <h3 className="mb-1.5 font-bold">
                Child items{' '}
                <span className="font-normal text-muted-foreground tabular-nums">
                  {links.children.length}
                </span>
              </h3>
              <LinkedItems links={links.children} project={project} onOpen={onOpenItem} />
            </section>
          ) : null}

          <section
            ref={commentsRef}
            aria-label="Comments"
            className="scroll-mt-[calc(4rem+env(safe-area-inset-top))] space-y-2.5"
          >
            <h3 className="px-1 text-lg font-bold">
              {toStory
                ? `Comments on the ${storyType}`
                : story
                  ? `Comments on this ${typeNoun(type)}`
                  : 'Comments'}
            </h3>
            <CommentThread
              key={threadId}
              id={threadId}
              project={project}
              tone={toStory ? 'story' : 'task'}
            />
          </section>

          <div className="space-y-2">
            <Disclosure title="Details" hint={form.dirty ? 'Not saved' : undefined}>
              <DetailsForm
                item={item}
                form={form}
                project={project}
                people={people}
                iterations={iterations}
                adoUrl={adoUrl}
              />
            </Disclosure>
            <Disclosure title="Attachments" hint={String(attachmentCount)}>
              <WorkItemAttachmentsPanel
                item={item}
                project={project}
                onChanged={refresh}
              />
            </Disclosure>
            {links.others.length + links.pages.length > 0 ? (
              <Disclosure
                title="Linked items"
                hint={String(links.others.length + links.pages.length)}
              >
                <LinkedItems
                  links={links.others}
                  pages={links.pages}
                  project={project}
                  onOpen={onOpenItem}
                />
              </Disclosure>
            ) : null}
            <Disclosure title="History">
              <HistoryList item={item} project={project} />
            </Disclosure>
          </div>
        </div>
      </div>

      {/* One dock at a time: unsaved edits come before a new comment. */}
      <div className="mobile-safe-bottom shrink-0 rounded-t-[1.625rem] bg-card shadow-[0_-4px_20px_rgb(0_0_0/0.08)]">
        {form.dirty ? (
          <div className="flex gap-2 p-3">
            <Button
              type="button"
              variant="outline"
              className="h-12.5 flex-1 text-base"
              disabled={busy}
              onClick={form.discard}
            >
              Discard
            </Button>
            <Button
              type="button"
              className="h-12.5 flex-2 text-base font-bold"
              disabled={busy}
              onClick={() => void saveDetails()}
            >
              {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
              Save changes
            </Button>
          </div>
        ) : (
          <CommentComposer
            itemId={id}
            itemLabel={typeNoun(type)}
            storyId={story?.id ?? null}
            storyLabel={storyType}
            target={target}
            onTargetChange={(next) => {
              setTarget(next);
              showComments();
            }}
            project={project}
            people={people}
            autoFocus={focusComments}
            onSent={onChanged}
          />
        )}
      </div>

      {stateOpen ? (
        <StateSheet
          item={item}
          project={project}
          onUpdated={refresh}
          onClose={() => setStateOpen(false)}
        />
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete #${id}?`}
        description="It moves to the Azure DevOps recycle bin and can be restored there."
        cancelLabel="Cancel"
        confirmLabel="Delete"
        busy={busy}
        onConfirm={() => void deleteItem()}
      />
    </>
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
