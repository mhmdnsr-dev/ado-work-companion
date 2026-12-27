# clear-feedback

Branch: feat/clear-feedback · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

From trying the app: logging past the remaining hours gave no clear hint, the hours number didn't look editable, and Follow didn't show it was saving.

## Decisions (with why)

- **Warn, never block.** Estimates are guesses, so going over is normal.
- **Empty means none left, once hours are logged** (`remainingHours`). Azure DevOps empties Remaining Work when an item is closed and leaves it empty when it's opened again; 3 of 4 closed items read on a real project were like that. The app showed "No estimate" and gave no hint. It doesn't write 0 there either: empty stays empty.
- **The offline queue** accepts empty where it sent 0, or it could take an hours save for lost and send it again.
- **An item nobody estimated gets no warning**: there is nothing to go over. With only an estimate it shows that.
- **Every save shows itself.** See "Saving is always visible" in `DESIGN.md`. Undo also says how it ended; before, a finished undo said nothing.

## Verification evidence (2026-12-27)

- `e2e/clear-feedback.spec.ts`, and `plan.over` in `log-work.test.ts`.
