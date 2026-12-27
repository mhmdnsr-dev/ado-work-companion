# working-days

Branch: feat/working-days · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

In Settings, next to the daily target: my working days and days off. They come from Azure DevOps, and I can change any of them.

## Decisions (with why)

- **Changes stay on the device.** Writing to ADO's capacity would change the team's plan, and most people may not have the permission.
- **Only the difference is stored** (`WorkDayChoices`): my own week, days I added, and ADO days I work anyway. So new days off in ADO still show up.
- **Days off come from the running sprint**, mine and the whole team's. ADO keeps them per sprint. Past ones are left out of the list.
- **They count in Sprint > Progress** ("your time left"), the only place that works with days. The hours ring keeps showing the daily target on a day off, because people do log time then.
- **2026-12-27: the Days off list left Settings.** Working days are enough to set there. Days off in ADO still count by themselves. Leave ADO doesn't have goes in with "I'm off on…" in Sprint > Progress, under the sum it changes; ones added earlier show up there. "I'll work" on an ADO day off is gone.
- **At least one working day**, or there would be nothing to count.

## Open questions

- None.

## Verification evidence (2026-12-27)

- `npm run verify` (200 unit tests, 6 new) and `npm run test:e2e` (123 of 123, 2 new).
- Settings at 360 and 1280px, light and dark, and at 125% text: nothing overflows, tap targets are at least 44px, axe finds 0 violations.
- Real project, read-only: the team's week was read, and the sprint had no days off still to come.
