# change-several

Branch: feat/change-several · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

At the start or end of a sprint, move, reschedule or assign many tasks in one go instead of one by one.

## Decisions (with why)

- **A visible Select button**, not a long press: rows already swipe, and a hidden gesture can't be found.
- **In progress cards can't be ticked.** They have their own buttons, and the lists below are where many items wait.
- **Search ticks the list only.** The tree also shows parents that didn't match, which would be easy to change by mistake.
- **States:** only those every ticked type has. "Removed" is left out.
- **A list to confirm before saving**, because Azure DevOps may email people for each item.
- **Each item is saved against the version on screen**, three at a time, so a newer change by someone else is never overwritten.
- **Undo** puts back only the field that changed, and only on items that were saved.

## Open questions

- None.

## Verification evidence (2026-12-27)

- `npm run verify` (207 unit tests, 6 new) and `npm run test:e2e` (131 of 131, 3 new). The new tests and the Follow ones passed 5 times in a row.
- 360 and 1280px, light and dark, and 125% text: nothing overflows, tap targets are at least 44px, axe finds 0 violations.
- Not tried on a real project, because it changes items and may email people. Lighthouse not run.
