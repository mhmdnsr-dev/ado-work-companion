'use client';

import { useEffect, useRef, useState, useLayoutEffect } from 'react';
import { Loader2 } from 'lucide-react';

import {
  fieldString,
  listWorkItemAttachments,
  takesTasks,
  workItemLongTexts,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { IdentityRef, WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { CommentIcon } from '@/components/icons';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import type { SearchableSelectOption } from '@/components/shared/searchable-select';
import { Button } from '@/components/ui/button';
import { WorkItemAttachmentsPanel } from '@/features/attachments';
import { OfflineLine, WaitingChanges } from '@/features/offline';
import { AddTask } from '@/features/work-items/add-task';
import {
  CommentComposer,
  type CommentTarget,
} from '@/features/work-items/comment-composer';
import { SinceLastLook } from '@/features/work-items/changed-since';
import { CommentThread, WaitingForMe } from '@/features/work-items/comment-thread';
import { DetailsForm } from '@/features/work-items/details-form';
import { Disclosure } from '@/features/work-items/disclosure';
import { HistoryList } from '@/features/work-items/history-list';
import { LinkedItems, linkedItems } from '@/features/work-items/linked-items';
import { LogTimeForm } from '@/features/work-items/log-time-form';
import { RichText } from '@/features/work-items/rich-text';
import { StateSheet } from '@/features/work-items/state-sheet';
import { TaskHeader } from '@/features/work-items/task-header';
import { InStory, TaskSummary } from '@/features/work-items/task-summary';
import { useTaskEdits } from '@/features/work-items/use-task-edits';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { useStoryColors } from '@/hooks';
import { cn } from '@/lib/utils';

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
  stateLookup,
  typeLookup,
  initialTarget,
  focusComments,
  onOpenItem,
  onBack,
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
  stateLookup?: WorkItemStateLookup;
  typeLookup?: WorkItemTypeLookup;
  initialTarget: CommentTarget;
  focusComments: boolean;
  onOpenItem: (id: number) => void;
  /** To the item this one was opened from. Missing on the first. */
  onBack?: () => void;
  onClose: () => void;
  /** Closes right away: there is nothing left to save. */
  onDeleted: () => void;
  /** Must be stable. True while details are edited and not saved. */
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { settings } = useConnection();
  const organization = settings.organization;
  const [target, setTarget] = useState<CommentTarget>(initialTarget);
  const [stateOpen, setStateOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const edits = useTaskEdits({ item, project, onDeleted });
  const { form, busy, saveDetails, deleteItem } = edits;

  const dirty = form.dirty;
  // Before anything else can happen: Back right after typing must ask.
  useLayoutEffect(() => {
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
  const logsHours = hasHourFields(item);
  const storyType = story ? fieldString(story, 'System.WorkItemType') : '';
  const storyId = story?.id ?? (takesTasks(item) ? id : null);
  const tone = useStoryColors(storyId ? [storyId] : []).get(storyId ?? 0);
  const toStory = target === 'story' && story?.id != null;
  const threadId = toStory ? story.id! : id;
  const longTexts = workItemLongTexts(item);
  const links = linkedItems(item);
  const attachmentCount = listWorkItemAttachments(item.relations).length;
  const adoUrl = `https://dev.azure.com/${encodeURIComponent(organization)}/${encodeURIComponent(project)}/_workitems/edit/${id}`;

  return (
    <div
      data-tone={tone}
      className={cn('flex min-h-0 flex-1 flex-col bg-background', !tone && 'tone-none')}
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <TaskHeader
          item={item}
          color={tone}
          typeLookup={typeLookup}
          adoUrl={adoUrl}
          onBack={onBack}
          onClose={onClose}
          onDelete={() => setConfirmDelete(true)}
        />
        <div className="space-y-3 px-3.5 pt-1 pb-5">
          <InStory story={story} color={tone} project={project} onOpenItem={onOpenItem}>
            <TaskSummary
              item={item}
              stateLookup={stateLookup}
              onChangeState={() => setStateOpen(true)}
            >
              {logsHours ? <LogTimeForm item={item} project={project} /> : null}
            </TaskSummary>
          </InStory>
          <OfflineLine />
          <WaitingChanges itemId={id} kinds={['state', 'hours']} />
          <SinceLastLook item={item} project={project} />
          {longTexts.map(({ label, html }) => (
            <section
              key={label}
              aria-label={label}
              className="rounded-xl bg-card p-card has-[button[aria-expanded]]:pb-1.5"
            >
              <h3
                className={cn(
                  'mb-1 font-semibold',
                  // On its own it's clear what the text is.
                  longTexts.length === 1 && label === 'Description' && 'sr-only',
                )}
              >
                {label}
              </h3>
              <RichText
                html={html}
                organization={organization}
                clampClassName="max-h-17"
                className="text-body"
              />
            </section>
          ))}

          {links.children.length > 0 || takesTasks(item) ? (
            <section
              aria-label="Child items"
              className="overflow-hidden rounded-xl bg-card px-card"
            >
              <div className="flex min-h-control-lg items-center justify-between gap-3">
                <h3 className="font-semibold">
                  Child items{' '}
                  <span className="font-normal text-muted-foreground tabular-nums">
                    {links.children.length}
                  </span>
                </h3>
                <AddTask story={item} project={project} label className="-me-3" />
              </div>
              <LinkedItems
                links={links.children}
                project={project}
                typeLookup={typeLookup}
                stateLookup={stateLookup}
                onOpen={onOpenItem}
              />
            </section>
          ) : null}

          <section
            ref={commentsRef}
            aria-label="Comments"
            className="scroll-mt-[calc(--spacing(16)+env(safe-area-inset-top))] space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1">
              <h3 className="flex items-center gap-2 text-heading">
                <CommentIcon className="icon-talk size-6 shrink-0" />
                {toStory ? `Comments on the ${storyType}` : 'Comments'}
              </h3>
              <WaitingForMe item={toStory ? story : item} project={project} />
            </div>
            <CommentThread
              key={threadId}
              id={threadId}
              project={project}
              people={people}
              subject={fieldString(toStory ? story : item, 'System.Title')}
              tone={toStory ? 'story' : 'task'}
            />
            <WaitingChanges itemId={threadId} kinds={['comment']} />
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
              <WorkItemAttachmentsPanel item={item} project={project} />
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
                  typeLookup={typeLookup}
                  stateLookup={stateLookup}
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
      <div className="mobile-safe-bottom shrink-0 rounded-t-panel bg-card shadow-dock">
        {form.dirty ? (
          <div className="flex gap-2 p-3">
            <Button
              type="button"
              variant="outline"
              className="h-control-field flex-1 text-body"
              disabled={busy}
              onClick={form.discard}
            >
              Discard
            </Button>
            <Button
              type="button"
              className="h-control-field flex-2 text-item"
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
          />
        )}
      </div>

      {stateOpen ? (
        <StateSheet item={item} project={project} onClose={() => setStateOpen(false)} />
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
    </div>
  );
}
