# work-item-save

Branch: fix/work-item-save · Started: 2026-12-26 · Status: shipped (2026-12-26, #43 → main via #48)

## Goal

Slice 1a of the My Work redesign: stop saves from losing data, before the task screen is rebuilt.

## Decisions (with why)

- **Send only changed fields** (`buildWorkItemEditPatches`). The form shows the description as plain text, and every save wrote that text back, erasing the formatting even when nobody touched it.
- **Edited descriptions** keep line breaks and escape markup. Markdown descriptions are saved as Markdown. A hint warns that editing a formatted one makes it plain text; the task screen slice will replace this with a read-only formatted view.
- **`updateWorkItemFrom`** sends `test /rev`, so it can't overwrite someone else's change. A new comment also raises the revision, so a mismatch alone isn't a conflict: if the fields being written are unchanged on the server, it retries on the latest revision. Otherwise it throws `WorkItemConflictError`.
- **On a conflict**, quick update reloads the item and saves nothing. The full form keeps what was typed and offers Reload.
- **Recent activity** skips to the newest revisions, because ADO lists them oldest first.

## Open questions

- None. A failed `test /rev` returns 412 on real ADO (checked 2026-12-26), and attachments are now removed safely (task screen slice).

## Progress log

- 2026-12-26: Built all three fixes.

## Verification evidence

- `npm run verify`.
- `npm run test:e2e`: 45/45, 5 of them new (`e2e/work-item-save.spec.ts`).
- Real ADO, read-only (2026-12-26): revisions come back oldest first, and skipping to the end returns the newest 8. 8 of 60 checked items have formatted descriptions, the ones a save used to flatten.
