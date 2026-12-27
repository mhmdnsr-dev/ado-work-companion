# weekly-summary

Branch: feat/weekly-summary · Started: 2026-12-27 · Status: shipped (2026-12-27, → main via #110)

## Goal

Replace the weekly report people write by hand: hours by day and User Story, finished work and what is open, as text to send.

## Decisions (with why)

- **Beside Standup, as its own sheet**, not a tab in it: the two answer different questions, and one more tap for either would be a step back.
- **No ticks to leave lines out**: the text can be edited, and ticks made the standup sheet busier.
- **No "of 40 hours"**: days off are only known for the running sprint, so the target would sometimes be wrong.
- **Six requests at a time**, because a week can touch many items and a phone shouldn't open them all at once.

## Open questions

- None.

## Progress log (dated)

- 2026-12-27: built with unit and end-to-end tests.

## Verification evidence (commands run, scores, screenshots)

- Read-only check on a real project, 2026-12-27, from a computer: this week 2.4 s (20 history requests), last week 2.8 s (28). Not timed on a phone.
