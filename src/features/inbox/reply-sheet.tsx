'use client';

import { fieldString, type CommentMention, type InboxEntry } from '@core/domain';
import type { WorkItemComment } from '@core/types';
import { useConnection } from '@/components/providers';
import { ActionSheet } from '@/features/work-items/action-sheet';
import { CommentBox } from '@/features/work-items/comment-box';
import { formatWhen } from '@/components/shared/format-when';
import { QuickReplies } from '@/features/work-items/quick-replies';
import { RichText } from '@/features/work-items/rich-text';
import {
  dropDraft,
  isOnlyGreeting,
  useCommentDraft,
} from '@/features/work-items/use-comment-draft';
import { useProjectOptions } from '@/features/work-items/use-project-options';

/** Answers one comment without leaving the Inbox. */
export function ReplySheet({
  entry,
  comment: asked,
  person,
  project,
  onSent,
  onClose,
}: {
  entry: InboxEntry;
  comment: WorkItemComment;
  /** Who wrote it. */
  person: CommentMention;
  project: string;
  onSent: () => void;
  onClose: () => void;
}) {
  const { item } = entry;
  const id = item.id!;
  const { organization } = useConnection().settings;
  const { people } = useProjectOptions({ organization, project });
  const comment = useCommentDraft({
    id,
    project,
    label: `${fieldString(item, 'System.WorkItemType')} ${id}`,
    people,
  });
  const { boxRef } = comment;

  return (
    <ActionSheet
      title={`Reply to ${person.name}`}
      subject={fieldString(item, 'System.Title') || 'Untitled'}
      initialFocus={boxRef}
      onClose={() => {
        // A name nobody added to isn't worth keeping. Anything else is.
        if (isOnlyGreeting(id, person)) dropDraft(id);
        onClose();
      }}
    >
      <div className="space-y-4">
        <blockquote className="rounded-lg bg-muted px-4 py-3">
          <p className="mb-1 text-meta text-muted-foreground">
            {formatWhen(asked.createdDate)}
          </p>
          <RichText
            html={asked.renderedText || asked.text || ''}
            organization={organization}
            clampClassName="max-h-44"
            className="text-body"
          />
        </blockquote>
        <CommentBox
          comment={comment}
          tone="task"
          canSend={!isOnlyGreeting(id, person)}
          onSent={() => {
            onSent();
            onClose();
          }}
        >
          <QuickReplies comment={comment} className="-mx-panel px-panel" />
        </CommentBox>
      </div>
    </ActionSheet>
  );
}
