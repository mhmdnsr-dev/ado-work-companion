# comment-reactions

Branch: feat/comment-reactions · Started: 2026-12-26 · Status: shipped (2026-12-26)

## Goal

See the reactions on any comment, and add or remove my own, on a task or its User Story.

## Decisions (with why)

- **The six reactions ADO has**, so they look the same on its own site.
- **Counts under the bubble, one tap to join in.** The smiley in the bubble opens all six and names who reacted. No press-and-hold: nothing on screen would show it exists.
- **Reactions come with the comments** (`$expand=all`), so showing them costs no extra request. Names load only when the smiley is opened.
- **Shown at once, taken back if saving fails.** No Undo message: a second tap is the undo.
- A reaction doesn't clear "Waiting for your reply": it may not be an answer.

## Open questions

- Whether ADO notifies the comment's author. Microsoft's pages for these calls don't say.

## Verification evidence (2026-12-26)

- `npm run verify` (175 unit tests) and `npm run test:e2e` (106 of 106).
- axe on the thread, the open picker and the User Story thread, 360 and 1280px, light and dark: 0 violations.
- Real project, read-only: existing reactions and the names behind them show. **Adding and removing one is only tested against the mock.**
