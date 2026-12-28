# own-quick-replies

Branch: feat/own-quick-replies · Started: 2026-12-28 · Status: in progress

## Goal

My own phrases under the comment box, instead of the two everyone had.

## Decisions (with why)

- **Kept on the device**, like task templates, and "Clear local preferences" leaves them: they are typed text, not a preference.
- **Today's two replies are the starting list.** Once changed, the list is mine; emptied, it stays empty.
- **"Save as quick reply" is in the ⋯ of a comment I sent**, not beside the box while writing. There it would take a row above the keyboard for every comment, for something done a few times.
- **A reply can't name a person.** Names in a saved comment are left out. Instead, the phrases stay after a name alone, so "@Lina" and a phrase take two taps.
- **Move up only** for the order: one 44px button per row, and it reaches every order.
- **Remove offers Undo** instead of asking, as templates do.
- `storedList` is the shared part of `useTaskTemplates` and `useQuickReplies`.

## Verification evidence (2026-12-28)

- `quick-replies.test.ts` and `e2e/quick-replies.spec.ts`.
- axe finds nothing on the task, Settings, the editor and the Inbox reply: 360px light, dark and 200% text, and 1280px.
- Not done: a real phone.
