# new-layouts

Branch: refactor/type-scale, then feat/new-layouts · Started: 2026-12-27 · Status: in progress

## Goal

New layouts on the same brand (logo, blue, ink, typeface): disciplined type, colour that tells stories, states and people apart, and fewer things to look at on a phone.

## Decisions (with why)

- **Layout: a mix, chosen from six mockups.**
  - Base is "Soft folders": each User Story is a pale folder in its own colour that frames its tasks, in My Work, the Inbox and the task screen. Solid headings were rejected as too strong; an earlier board had strained the eyes.
  - From "One at a time": the hours slider, and the colour that rises as hours are logged, on the task screen only.
  - From "Story chats": the sprint map as the phone board. A block per task, a row per story, a column per state; tapping a block shows the task and moves it.
  - Not taken: one stream of comments, hours and moves per story, because it needs more requests and could open slowly.
- **Five story colours, not six**: a sixth was too close to another for colour-blind people. The story's name is always beside its colour, because colours repeat after five.
- **Eight type styles, three weights**, enforced by ESLint, because the app had grown to 18 sizes and 5 weights.
- No daily job may take more taps than before.

## Open questions

- At 125% text on a 360px phone, the My Work title is cut and the focus card's Log time wraps. Older than this work; fix with the My Work layout.

## Progress log (dated)

- 2026-12-27: mockups chosen; type scale built.

## Verification evidence (commands run, scores, screenshots)
