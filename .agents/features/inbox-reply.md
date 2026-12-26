# inbox-reply

Branch: feat/inbox-reply · Started: 2026-12-26 · Status: shipped (2026-12-27)

## Goal

Answer a comment from the Inbox without opening the whole task first.

## Decisions (with why)

- **One comment box, two places.** `useCommentDraft` (draft, mentions, sending, undo) and `CommentBox` (box, people list, Send) are shared by the task screen and `ReplySheet`, so text started in one is in the other.
- **Mentions name the author, Following doesn't.** A mention notifies the person. Someone who asked me expects that; someone who only commented on an item I follow may not.
- **Send is off while only the name is there**, and closing then drops it, so no empty "@Name" is sent or left as a draft.
- **No button once I've answered**, or when the newest comment is mine. Tapping the row still opens the task.

## Open questions

- Not tried on a real project: a reply notifies people. Not tried with a phone's own keyboard open.

## Verification evidence (2026-12-26)

- `npm run verify` (192 unit tests) and `npm run test:e2e` (118 of 118, 4 new).
- axe on the list and the sheet at 360 and 1280px, light and dark: 0 violations.
- 360x800, 125% text, and a 420px high window, about what a keyboard leaves.
- The tests caught the cursor starting before the name. `ActionSheet` now puts it after any text already in the box.
