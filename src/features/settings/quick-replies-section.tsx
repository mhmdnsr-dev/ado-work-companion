'use client';

import { useRef, useState } from 'react';
import { ArrowUp, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';

import {
  MAX_REPLIES,
  MAX_REPLY_LENGTH,
  moveReplyUp,
  replyProblem,
  withReply,
} from '@core/domain';
import { CommentIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SettingsSection } from '@/features/settings/settings-section';
import { ActionSheet } from '@/features/work-items/action-sheet';
import { useQuickReplies } from '@/hooks';

const NOT_SAVED = 'This browser could not save your quick replies.';

/** My phrases under the comment box: add, change, order and remove. */
export function QuickRepliesSection() {
  const [replies, change] = useQuickReplies();
  /** The reply being changed, or null for a new one. */
  const [editing, setEditing] = useState<{ before: string | null } | null>(null);

  return (
    <SettingsSection
      icon={CommentIcon}
      color="icon-talk"
      title="Quick replies"
      description="Your phrases under the comment box. They stay on this device."
      labelledBy="settings-quick-replies"
    >
      {replies.length > 0 ? (
        <ul
          aria-label="Quick replies"
          className="mb-3 divide-y divide-border overflow-hidden rounded-lg border border-border"
        >
          {replies.map((reply, index) => (
            <li key={reply} className="flex items-center">
              <button
                type="button"
                onClick={() => setEditing({ before: reply })}
                className="flex min-h-control-md min-w-0 flex-1 items-center gap-3 py-2 ps-4 pe-2 text-start transition-colors hover:bg-muted/60 focus-visible:rounded-lg focus-visible:ring-offset-0 focus-visible:ring-inset"
              >
                <span className="sr-only">Edit</span>
                <span dir="auto" className="line-clamp-2 min-w-0 flex-1 break-words">
                  {reply}
                </span>
                <Pencil className="size-4.5 shrink-0 text-muted-foreground" aria-hidden />
              </button>
              {index > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Move “${reply}” up`}
                  className="mx-1 text-muted-foreground"
                  onClick={() => {
                    if (!change((all) => moveReplyUp(all, reply))) toast.error(NOT_SAVED);
                  }}
                >
                  <ArrowUp className="size-4.5" aria-hidden />
                </Button>
              ) : (
                // Keeps the pencils in one line.
                <span className="mx-1 w-control shrink-0" />
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {replies.length < MAX_REPLIES ? (
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => setEditing({ before: null })}
        >
          <Plus className="size-4" aria-hidden />
          Add a quick reply
        </Button>
      ) : (
        <p className="text-meta text-muted-foreground">
          {MAX_REPLIES} is the most. Remove one to add another.
        </p>
      )}
      {editing ? (
        <ReplyEditor before={editing.before} onClose={() => setEditing(null)} />
      ) : null}
    </SettingsSection>
  );
}

function ReplyEditor({
  before,
  onClose,
}: {
  before: string | null;
  onClose: () => void;
}) {
  const [replies, change] = useQuickReplies();
  const [text, setText] = useState(before ?? '');
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const problem = replyProblem(replies, text, before);
  const changed = text.trim() !== (before ?? '');

  function save() {
    if (problem || !changed) return;
    if (change((all) => withReply(all, text, before))) onClose();
    else toast.error(NOT_SAVED);
  }

  function remove(reply: string) {
    const position = replies.indexOf(reply);
    if (!change((all) => all.filter((other) => other !== reply)))
      return void toast.error(NOT_SAVED);
    toast.success('Quick reply removed', {
      action: {
        label: 'Undo',
        onClick: () => change((all) => all.toSpliced(Math.max(0, position), 0, reply)),
      },
    });
    onClose();
  }

  return (
    <ActionSheet
      title={before === null ? 'New quick reply' : 'Edit quick reply'}
      subject="One tap puts it in the comment box."
      unsaved={changed}
      initialFocus={boxRef}
      onClose={onClose}
    >
      <form
        aria-label="Quick reply"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="quick-reply">Text</Label>
          <Textarea
            id="quick-reply"
            ref={boxRef}
            value={text}
            dir="auto"
            maxLength={MAX_REPLY_LENGTH}
            placeholder="Deployed to staging, please test."
            aria-invalid={problem === 'same'}
            aria-describedby="quick-reply-problem"
            onChange={(event) => setText(event.target.value)}
          />
          <p
            id="quick-reply-problem"
            role="status"
            className="text-label text-destructive empty:hidden"
          >
            {problem === 'same' ? 'You already have this one.' : null}
          </p>
        </div>
        <div className="flex gap-2">
          {before !== null ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              className="flex-1"
              onClick={() => remove(before)}
            >
              Remove
            </Button>
          ) : null}
          <Button
            type="submit"
            size="md"
            className="flex-1"
            disabled={problem !== null || !changed}
          >
            Save
          </Button>
        </div>
      </form>
    </ActionSheet>
  );
}
