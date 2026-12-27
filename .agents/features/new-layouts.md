# new-layouts

Branch: feat/new-layouts (parts merge there first) · Started: 2026-12-27 · Status: shipped (2026-12-27, → main via #110)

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
- **My Work has one list, by story**, instead of a card row, Up next and headings: the task I'm on sits with the others of its story, so nothing is hidden to the side. Only the latest task in progress per story is shown in full, or a long list would push the rest away; the others keep their swipe, menu and nudge.
- **The slider replaced the − and + in the Log time sheet too**, so one job has one control. It stops at 8 hours, where half hours are still about 20px apart on a 360px phone; longer logs are typed. The Today sheet keeps its steppers, because it logs on many tasks at once.
- **The map replaces the one-column phone board, and Board / Progress both stay** (chosen from a working preview). It trades titles for seeing every state at once, because My Work already lists my tasks by title. Moving is still two taps; logging from the board takes one more than the old swipe.
- **Search isn't grouped by story**: results are ordered by match and date, and folders would hide that. A coloured line in each row says the story instead.
- **Setup is two steps with one button each.** Before, Save said "saved" even when Azure DevOps refused the token, and Continue dropped a project picked but not saved.
- **Settings starts with a closed Connection card**: it's set once, and its form pushed the daily settings two screens down.
- **New work item shows five fields; the rest is one tap away.** Setting another sprint or priority takes one more tap than before, because the defaults usually fit.
- No daily job may take more taps than before.

## Open questions

- None.

## Progress log (dated)

- 2026-12-27: mockups chosen; type scale built (#102).
- 2026-12-27: My Work in story folders, story and person colours, state labels (#103).
- 2026-12-27: task screen in the story's colour, rising with the hours; hours slider (#104).
- 2026-12-27: sprint map as the phone board; Progress tasks in story folders; story colours on the desktop board (#105).
- 2026-12-27: Inbox in story folders; Search rows name their story in its colour (#106).
- 2026-12-27: sheets, New work item, Queries, Settings, setup, Help, empty and error states; README pictures remade.

## Verification evidence (commands run, scores, screenshots)
