'use client';

import { useEffect, useRef, useState } from 'react';

import type { IdentityRef } from '@core/types';
import { StoryIcon, TaskIcon } from '@/components/icons';
import { CommentBox } from '@/features/work-items/comment-box';
import { QuickReplies } from '@/features/work-items/quick-replies';
import { useCommentDraft } from '@/features/work-items/use-comment-draft';
import { cn } from '@/lib/utils';

export type CommentTarget = 'item' | 'story';

/**
 * The comment box, always in reach. With a User Story above the item it can
 * post to either; its colour follows the target, so nobody posts to the wrong
 * one by accident.
 */
export function CommentComposer({
  itemId,
  itemLabel,
  storyId,
  storyLabel,
  target,
  onTargetChange,
  project,
  people,
  autoFocus,
}: {
  itemId: number;
  /** "task", "bug", … */
  itemLabel: string;
  storyId: number | null;
  /** "User Story", "Feature", … */
  storyLabel: string;
  target: CommentTarget;
  onTargetChange: (target: CommentTarget) => void;
  project: string;
  people: IdentityRef[];
  autoFocus: boolean;
}) {
  const toStory = target === 'story' && storyId != null;
  const comment = useCommentDraft({
    id: toStory ? storyId : itemId,
    project,
    label: toStory ? `the ${storyLabel}` : `this ${itemLabel}`,
    people,
  });
  const { boxRef, draft, talking } = comment;

  useEffect(() => {
    if (autoFocus) boxRef.current?.focus({ preventScroll: true });
  }, [autoFocus, boxRef]);

  /** The choices show while writing, so the thread gets the room until then. */
  const [writing, setWriting] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);
  const open = writing || toStory || draft.text !== '';
  useEffect(() => {
    if (!writing) return;
    // Not on blur: iPhones report one before a tapped choice gets its click.
    const leave = (event: Event) => {
      if (!dockRef.current?.contains(event.target as Node)) setWriting(false);
    };
    document.addEventListener('pointerdown', leave);
    document.addEventListener('focusin', leave);
    return () => {
      document.removeEventListener('pointerdown', leave);
      document.removeEventListener('focusin', leave);
    };
  }, [writing]);

  return (
    <div ref={dockRef} onFocus={() => setWriting(true)}>
      <CommentBox
        comment={comment}
        tone={toStory ? 'story' : 'task'}
        floatingPeople
        className="px-3 pt-2.5 pb-3"
      >
        {open && storyId != null ? (
          <div
            role="group"
            aria-label="Comment on"
            className="grid animate-in grid-cols-2 gap-1 rounded-full bg-accent p-0.75 duration-quick fade-in slide-in-from-bottom-1"
          >
            {(
              [
                [
                  'item',
                  `This ${itemLabel}`,
                  TaskIcon,
                  'bg-primary text-primary-foreground [--icon-cut:var(--primary)]',
                ],
                ['story', storyLabel, StoryIcon, 'bg-tone-deep text-on-fill'],
              ] as const
            ).map(([value, text, Icon, active]) => (
              <button
                key={value}
                type="button"
                aria-pressed={target === value}
                onClick={() => onTargetChange(value)}
                className={cn(
                  'flex h-control min-w-0 items-center justify-center gap-2 rounded-full px-3 text-label transition-colors [--icon-cut:var(--accent)] focus-visible:rounded-full',
                  target === value && active,
                )}
              >
                <Icon className="size-4.5 shrink-0" />
                <span className="truncate">{text}</span>
              </button>
            ))}
          </div>
        ) : null}

        {open ? (
          <QuickReplies
            comment={comment}
            talking={talking}
            canEdit
            className="-mx-3 px-3"
          />
        ) : null}
      </CommentBox>
    </div>
  );
}
