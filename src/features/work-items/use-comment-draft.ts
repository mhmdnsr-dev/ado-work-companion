'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import {
  buildCommentHtml,
  fieldString,
  identityDisplayName,
  type CommentAttempt,
  type CommentMention,
  type CommentText,
} from '@core/domain';
import type { IdentityRef, WorkItemComment } from '@core/types';
import { useConnection } from '@/components/providers';
import { toastWaiting } from '@/features/offline/toast-waiting';
import { gotNoAnswer, useOfflineQueue } from '@/features/offline/use-offline-queue';
import { useComments } from '@/features/work-items/comment-thread';
import { useMentionText } from '@/features/work-items/use-mention-text';
import { useItemChanges } from '@/features/work-items/use-item-changes';
import { workItemQuery } from '@/features/work-items/item-queries';
import { useCurrentUser } from '@/hooks';
import { toastWhile } from '@/lib/toast-while';

const EMPTY: CommentText = { text: '', mentions: [] };

/** Unsent comments by work item, kept while the app is open. */
const drafts = new Map<number, CommentText>();

const greeting = ({ name }: CommentMention) => `@${name} `;

/** Starts an answer with the person's name, unless something is written already. */
export function startReply(id: number, person: CommentMention) {
  if (!drafts.has(id)) drafts.set(id, { text: greeting(person), mentions: [person] });
}

/** Whether the draft is still only the name, so there's nothing to send or keep. */
export function isOnlyGreeting(id: number, person: CommentMention): boolean {
  return drafts.get(id)?.text.trim() === greeting(person).trim();
}

export function dropDraft(id: number) {
  drafts.delete(id);
}

function useDraft(id: number) {
  const [, setVersion] = useState(0);
  return {
    draft: drafts.get(id) ?? EMPTY,
    setDraft: (next: CommentText) => {
      if (next.text) drafts.set(id, next);
      else drafts.delete(id);
      setVersion((version) => version + 1);
    },
  };
}

/** A comment being written on one item: its draft, its mentions, and sending it. */
export function useCommentDraft({
  id,
  project,
  label,
  people,
}: {
  id: number;
  project: string;
  /** "this task", "the User Story", … */
  label: string;
  people: IdentityRef[];
}) {
  const { api, settings } = useConnection();
  const queue = useOfflineQueue();
  const queryClient = useQueryClient();
  const changes = useItemChanges(project);
  const { currentUserId } = useCurrentUser();
  const [sending, setSending] = useState(false);
  const { draft, setDraft } = useDraft(id);
  const writing = useMentionText(draft, setDraft, people);
  const thread = useComments(id, project);

  // The people already talking here are the likely ones to answer.
  const talking = new Map<string, string>();
  for (const { createdBy } of [...(thread.data ?? [])].reverse()) {
    if (createdBy?.id && createdBy.id !== currentUserId && talking.size < 2)
      talking.set(createdBy.id, identityDisplayName(createdBy));
  }

  /** In the thread at once, and then as Azure DevOps shows it. */
  function show(comment: WorkItemComment) {
    queryClient.setQueryData<WorkItemComment[]>(
      adoQueryKeys.workItems.comments(settings.organization, id),
      (thread) => thread && [...thread, comment],
    );
    void changes.reread(id, 'comment');
  }

  /** Keeps it on this device until there is a connection. */
  async function sendLater(html: string, attempts: CommentAttempt[]): Promise<boolean> {
    const scope = { api, organization: settings.organization, project };
    const item = queryClient.getQueryData(workItemQuery(scope, id).queryKey)?.data;
    const added = await queue.add({
      kind: 'comment',
      project,
      itemId: id,
      itemTitle: (item && fieldString(item, 'System.Title')) || `#${id}`,
      html,
      attempts,
    });
    if (added == null) return false;
    setDraft(EMPTY);
    toastWaiting(added);
    return true;
  }

  /** False when nothing was sent. What was typed is still there then. */
  async function send(): Promise<boolean> {
    const text = draft.text.trim();
    if (!api || !text || sending) return false;
    setSending(true);
    const html = buildCommentHtml(text, draft.mentions);
    try {
      if (queue.mustQueue(id) && (await sendLater(html, []))) return true;
      const saved = await api.addWorkItemComment({ id, project, text: html });
      setDraft(EMPTY);
      show(saved.data);
      const commentId = saved.data.id;
      toast.success(`Commented on ${label}`, {
        action:
          commentId == null
            ? undefined
            : {
                label: 'Undo',
                onClick: () =>
                  void toastWhile(
                    'Removing the comment…',
                    api
                      .deleteWorkItemComment({ id, commentId, project })
                      .then(() => void changes.reread(id, 'comment')),
                  ).then(
                    () => toast.success('Comment removed'),
                    () => toast.error('Could not remove the comment'),
                  ),
              },
      });
      return true;
    } catch (error) {
      if (queue.canQueue && gotNoAnswer(error)) {
        const newest = thread.data?.map((comment) => comment.id ?? 0);
        const after = newest ? Math.max(0, ...newest) : null;
        if (await sendLater(html, [{ at: Date.now(), after }])) return true;
      }
      toast.error(error instanceof Error ? error.message : 'Could not add the comment');
      return false;
    } finally {
      setSending(false);
    }
  }

  return { ...writing, label, sending, talking, send };
}
