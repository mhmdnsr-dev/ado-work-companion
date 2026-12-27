# sprint-days-off

Branch: feat/days-off-calendar · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

Days off that are easy to find and look like the app, and a calmer task screen.

## Decisions (with why)

- **Days off belong to the sprint** (user): they are occasional and change that sprint's time. Working days are the normal week and stay in Settings. The calendar shows only the current sprint.
- **Stored as dates on the device**, not under a sprint's ID. A date falls in one sprint anyway, and it survives a sprint whose dates move. Ranges saved by the older form still count.
- **One tap per day, no form.** The browser's date fields looked foreign and needed First day, Last day and Add. Tapping again is the undo.
- **ADO's days off can't be changed here.** The app never writes capacity.
- **Settings links to it**, and the link shows my own sprint even if Everyone was shown last.
- **The task screen's colour no longer rises.** With all hours done the whole area turned the strong shade, under white, blue and amber. A slim bar shows the same.
- **Hours box:** even padding, no gap before "h", and one focus ring instead of two.

## Open questions

- Leave after this sprint can't be entered until its sprint starts.

## Progress log

- 2026-12-27: Built.

## Verification evidence

- `npm run verify`: 294 unit tests. `npx playwright test`: 163 of 163.
- 360px light, dark and 125% text, and 1280px: no sideways scroll, no cut text, no axe violations on the task screen, days off and Settings.
- The Settings link brings the calendar fully into view at normal and 125% text.
- Not tried: a real phone, or capacity days off on a real project.
