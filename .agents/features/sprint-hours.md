# sprint-hours

Branch: feat/sprint-capacity · Started: 2026-12-26 · Status: in progress

## Goal

In Sprint > Progress, show my time left, estimated, completed and remaining hours, and how they relate at a glance.

## Decisions (with why)

- **Working days, not calendar days.** The team's working days and days off come from ADO, so weekends and holidays don't look like free time.
- **Hours per day** (`useHoursPerDay`, shared with the timesheet): my own number from Settings, else my capacity in ADO's sprint, else the latest earlier sprint that has it, else 8. Teams sometimes forget to fill in a sprint, and the sprint before is a better guess than 8.
- **Hours logged today are taken out of today**, or the afternoon would still show a whole free day.
- **Three bars on one scale** instead of a gauge: a single needle can't show the estimate, the work and the time together.
- **The verdict is only for me.** Someone else's hours per day aren't known. The whole team doesn't get the card: its remaining hours come from Analytics, and two different totals on one screen would confuse.
- The estimate moved here from Sprint details, so it's counted over the same items as the other numbers.

## Open questions

- ADO keeps calling a finished sprint "current" until the next one starts. The card then says the sprint has ended.

## Verification evidence (2026-12-26)

- `npm run verify` (188 unit tests) and `npm run test:e2e` (114 of 114).
- axe on Progress at 360 and 1280px, light and dark, in every state: 0 violations.
- `dataviz` palette check: light passes. In dark, the app's mint is brighter than the recommended band; kept, so logged hours look the same everywhere.
- Real project, read-only: the ended sprint, and the same sprint with the clock set to its middle.
