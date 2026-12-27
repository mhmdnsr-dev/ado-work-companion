# clear-feedback

Branch: feat/clear-feedback · Started: 2026-12-27 · Status: in progress

## Goal

From trying the app: logging past the remaining hours gave no clear hint, the hours number didn't look editable, and Follow didn't show it was saving.

## Decisions (with why)

- **Warn, never block.** Estimates are guesses, so going over is normal.
- **Empty is not zero.** Closed items on a real project have no Remaining Work at all, and got no hint. They are now measured against the estimate, and a closed item says it's closed.
- **An item nobody estimated gets no warning**: there is nothing to go over.
- **Every save shows itself.** See "Saving is always visible" in `DESIGN.md`. Undo also says how it ended; before, a finished undo said nothing.

## Verification evidence (2026-12-27)

- `e2e/clear-feedback.spec.ts`, and `plan.over` in `log-work.test.ts`.
