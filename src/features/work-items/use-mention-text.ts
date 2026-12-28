'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { identityDisplayName, type CommentMention, type CommentText } from '@core/domain';
import type { IdentityRef } from '@core/types';

/** Typing in a comment box, with "@" to mention someone. Who keeps the text is up to the caller. */
export function useMentionText(
  draft: CommentText,
  setDraft: (next: CommentText) => void,
  people: IdentityRef[],
) {
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const [caret, setCaret] = useState(0);

  // "@" plus up to three words right before the caret opens the people list.
  const typed = /(?:^|\s)@([^\s@]*(?: [^\s@]+){0,2})$/.exec(draft.text.slice(0, caret));
  const search = typed?.[1]?.toLowerCase();
  const picked = new Set(draft.mentions.map((mention) => mention.name.toLowerCase()));
  const matches =
    search === undefined || picked.has(search)
      ? []
      : people
          .filter(
            (person) =>
              person.id &&
              (identityDisplayName(person).toLowerCase().includes(search) ||
                person.uniqueName?.toLowerCase().includes(search)),
          )
          .slice(0, 6);

  function write(next: CommentText, position = next.text.length) {
    // Rendered right away, so the caret is in place before the next keystroke.
    flushSync(() => {
      setDraft(next);
      setCaret(position);
    });
    boxRef.current?.focus();
    boxRef.current?.setSelectionRange(position, position);
  }

  function mention(person: CommentMention, start: number, end: number) {
    const before = `${draft.text.slice(0, start)}@${person.name} `;
    write(
      {
        text: before + draft.text.slice(end),
        mentions: [...draft.mentions.filter((entry) => entry.id !== person.id), person],
      },
      before.length,
    );
  }

  return {
    boxRef,
    draft,
    matches,
    write,
    setText: (text: string) => setDraft({ ...draft, text }),
    setCaret,
    mention,
    /** Replaces the "@na" being typed. */
    pick: (person: CommentMention) =>
      mention(person, caret - (typed?.[1]?.length ?? 0) - 1, caret),
  };
}

/** What a comment box needs, for a new comment or an edit. */
export type CommentWriting = ReturnType<typeof useMentionText> & {
  /** Names the box: "Comment on this task". */
  label: string;
  sending: boolean;
  /** False when nothing was saved. What was typed is still there then. */
  send: () => Promise<boolean>;
};
