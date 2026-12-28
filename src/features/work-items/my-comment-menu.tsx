'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Ellipsis, ExternalLink, MessageSquarePlus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import {
  commentFormat,
  commentToText,
  replyProblem,
  textToComment,
  withReply,
  withoutMentions,
  type CommentText,
} from '@core/domain';
import type { IdentityRef, WorkItemComment } from '@core/types';
import { useConnection } from '@/components/providers';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ActionSheet } from '@/features/work-items/action-sheet';
import { CommentBox } from '@/features/work-items/comment-box';
import { useItemChanges } from '@/features/work-items/use-item-changes';
import { useMentionText } from '@/features/work-items/use-mention-text';
import { useQuickReplies } from '@/hooks';
import { toastWhile } from '@/lib/toast-while';

interface MyComment {
  /** The work item it is on. */
  id: number;
  comment: WorkItemComment;
  project: string;
}

/** Edits or deletes a comment, and shows it in the thread at once. */
function useMyComment({ id, comment, project }: MyComment) {
  const { api, settings } = useConnection();
  const queryClient = useQueryClient();
  const changes = useItemChanges(project);
  const target = { id, commentId: comment.id!, project };

  function show(update: (thread: WorkItemComment[]) => WorkItemComment[]) {
    queryClient.setQueryData<WorkItemComment[]>(
      adoQueryKeys.workItems.comments(settings.organization, id),
      (thread) => thread && update(thread),
    );
    void changes.reread(id, 'comment');
  }

  return {
    async save(text: string) {
      if (!api) throw new Error('Connection is not ready.');
      const format = commentFormat(comment);
      const { data } = await api.updateWorkItemComment({ ...target, text, format });
      show((thread) =>
        thread.map((other) =>
          other.id === comment.id
            ? // The answer leaves the reactions out.
              { ...other, text, renderedText: data.renderedText, version: data.version }
            : other,
        ),
      );
    },
    async remove() {
      if (!api) throw new Error('Connection is not ready.');
      await api.deleteWorkItemComment(target);
      show((thread) => thread.filter((other) => other.id !== comment.id));
    },
  };
}

/** Edit and Delete, on my own comments only. */
export function MyCommentMenu({
  people,
  subject,
  className,
  ...props
}: MyComment & {
  people: IdentityRef[];
  /** The title of the item it is on. */
  subject: string;
  className?: string;
}) {
  const { organization } = useConnection().settings;
  const { remove } = useMyComment(props);
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const typed = commentToText(props.comment);
  const [replies, changeReplies] = useQuickReplies();
  /** Decided on opening: an item that goes while the menu closes loses the focus. */
  const [canSaveReply, setCanSaveReply] = useState(false);
  const phrase = typed ? withoutMentions(typed) : '';
  const item =
    'min-h-control-md gap-3 px-3 text-item [--icon-cut:var(--popover)] focus:[--icon-cut:var(--accent)]';

  function saveReply() {
    if (!changeReplies((all) => withReply(all, phrase)))
      return void toast.error('This browser could not save your quick replies.');
    toast.success('Saved as a quick reply', {
      action: {
        label: 'Undo',
        onClick: () => changeReplies((all) => all.filter((other) => other !== phrase)),
      },
    });
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await remove();
      toast.success('Comment deleted');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not delete the comment',
      );
      setDeleting(false);
      setOpen(null);
    }
  }

  return (
    <>
      <DropdownMenu
        modal={false}
        onOpenChange={(opens) => {
          if (opens) setCanSaveReply(replyProblem(replies, phrase) === null);
        }}
      >
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Edit or delete your comment"
            className={className}
          >
            <Ellipsis className="size-5" aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-48"
          // As on a task's card: a message's Undo gives the focus back just now.
          onFocusOutside={(event) => event.preventDefault()}
        >
          {typed ? (
            <DropdownMenuItem className={item} onSelect={() => setOpen('edit')}>
              <Pencil className="size-5" aria-hidden />
              Edit
            </DropdownMenuItem>
          ) : (
            // Its table, picture or formatting would be lost in our box.
            <DropdownMenuItem className={item} asChild>
              <a
                href={`https://dev.azure.com/${encodeURIComponent(organization)}/${encodeURIComponent(props.project)}/_workitems/edit/${props.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="size-5" aria-hidden />
                Edit in Azure DevOps
              </a>
            </DropdownMenuItem>
          )}
          {canSaveReply ? (
            <DropdownMenuItem className={item} onSelect={saveReply}>
              <MessageSquarePlus className="size-5" aria-hidden />
              Save as quick reply
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            variant="destructive"
            className={item}
            onSelect={() => setOpen('delete')}
          >
            <Trash2 className="size-5" aria-hidden />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {open === 'edit' && typed ? (
        <EditComment
          {...props}
          before={typed}
          people={people}
          subject={subject}
          onClose={() => setOpen(null)}
        />
      ) : null}
      <ConfirmDialog
        open={open === 'delete'}
        onOpenChange={(next) => !next && setOpen(null)}
        title="Delete your comment?"
        description="It’s removed from Azure DevOps for everyone, and can’t be brought back here."
        cancelLabel="Cancel"
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function EditComment({
  before: opened,
  people,
  subject,
  onClose,
  ...props
}: MyComment & {
  before: CommentText;
  people: IdentityRef[];
  subject: string;
  onClose: () => void;
}) {
  const { save } = useMyComment(props);
  // A refresh behind the sheet must not change what is compared or undone.
  const [before] = useState({ ...opened, saved: props.comment.text ?? '' });
  const [draft, setDraft] = useState<CommentText>(opened);
  const [sending, setSending] = useState(false);
  const writing = useMentionText(draft, setDraft, people);
  const changed = draft.text.trim() !== before.text.trim();

  async function send() {
    setSending(true);
    try {
      await save(
        textToComment(
          { ...draft, text: draft.text.trim() },
          commentFormat(props.comment),
        ),
      );
      toast.success('Comment changed', {
        action: {
          label: 'Undo',
          onClick: () =>
            void toastWhile('Changing it back…', save(before.saved)).then(
              () => toast.success('Comment changed back'),
              () => toast.error('Could not change the comment back'),
            ),
        },
      });
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the comment');
      return false;
    } finally {
      setSending(false);
    }
  }

  return (
    <ActionSheet
      title="Edit your comment"
      subject={subject}
      unsaved={changed}
      initialFocus={writing.boxRef}
      onClose={onClose}
    >
      <CommentBox
        comment={{ ...writing, label: '', sending, send }}
        tone="task"
        editing
        canSend={changed}
        onSent={onClose}
      />
    </ActionSheet>
  );
}
