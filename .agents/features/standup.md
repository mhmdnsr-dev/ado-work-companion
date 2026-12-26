# standup

Branch: feat/standup · Started: 2026-12-26 · Status: shipped (2026-12-26), checkboxes in progress on feat/standup-today

## Goal

The daily standup as text, made from task history, ready to paste into Teams.

## Decisions (with why)

- **Last active day instead of yesterday or a weekend setting.** Weekends differ by country, and people take days off.
- **Looks back 1, then 3, then 7 days**, so a normal day reads as little history as possible.
- **Editable text, not a card.** People always want to change a line before they send it.
- **Copy and Share only.** Posting to Teams directly would need another sign-in.
- Reuses the timesheet's query and history reading (`revisionsSince`, now in `work-items`).

- **Checkboxes for Today** (feat/standup-today). The app can't know the plan: with one task in progress, unstarted ones never showed, and with many, all of them did.
- **The text decides what is ticked.** Ticking adds or removes one line by its ID, so edits by hand survive, and deleting a line unticks it.

## Open questions

- "In progress" follows the state category in ADO. A project can put a state named Resolved in that category, and such tasks then start ticked.

- Items someone else assigned to me aren't mentioned: they aren't my changes, so the query doesn't return them.

## Verification evidence (2026-12-26)

- `npm run verify` (167 unit tests) and `npm run test:e2e` (101 of 101).
- axe on the sheet, the Today sheet and My Work, light and dark: 0 violations. No sideways scroll at 360, 768 and 1280px.
- Real project, read-only: on a Saturday it found the previous Wednesday. 2.8 seconds and 39 requests on the development server, looking back 7 days.
- Not tried: Share on a real phone.

Checkboxes (2026-12-26):

- `npm run verify` (172 unit tests) and `npm run test:e2e` (103 of 103).
- axe on the sheet at 360 and 1280px, light and dark: 0 violations. Rows are at least 44px high.
- Real project, read-only: six tasks in progress started ticked, one from Up next was there to add, and unticking removed only its line.
