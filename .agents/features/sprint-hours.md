# sprint-hours

Branch: feat/sprint-capacity, then feat/sprint-progress-redesign · Started: 2026-12-26 · Status: in progress

## Goal

In Sprint > Progress, show my time left, estimated, completed and remaining hours, and how they relate at a glance.

## Decisions (with why)

- **Working days, not calendar days.** The team's working days and days off come from ADO, so weekends and holidays don't look like free time.
- **Hours per day** (`useHoursPerDay`, shared with the timesheet): my own number from Settings, else my capacity in ADO's sprint, else the latest earlier sprint that has it, else 8. Teams sometimes forget to fill in a sprint, and the sprint before is a better guess than 8.
- **Hours logged today are taken out of today**, or the afternoon would still show a whole free day.
- **Three bars on one scale** instead of a gauge: a single needle can't show the estimate, the work and the time together.
- **The verdict is only for me.** Someone else's hours per day aren't known. The whole team doesn't get the card: its remaining hours come from Analytics, and two different totals on one screen would confuse.
- The estimate moved here from Sprint details, so it's counted over the same items as the other numbers.

## Redesign (feat/sprint-progress-redesign)

- **Why:** remaining hours showed four times on Progress and completed hours three times. The user chose "answer first" from two mockups.
- The hero, Your hours, Open work, By state and Sprint details became a hero, Against the estimate and Items. Burndown and the time sum are closed by default.
- **Everyone keeps its own button** and the scope row stays, because the board uses both.
- Checked at 360x800 and with 125% text, for an Oppo Reno5 4G and similar phones.

## Open questions

- ADO keeps calling a finished sprint "current" until the next one starts. The card then says the sprint has ended.

## Verification evidence (2026-12-26)

- `npm run verify` (192 unit tests) and `npm run test:e2e` (114 of 114).
- axe on Progress at 360 and 1280px, light and dark, in every state: 0 violations.
- `dataviz` palette check: light passes. In dark, the app's mint is brighter than the recommended band; kept, so logged hours look the same everywhere.
- Real project, read-only: the ended sprint, and the same sprint with the clock set to its middle.
