# task-timer

Branch: feat/task-timer · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

Hours are logged from memory at the end of the day. Time a task instead, then check and log what it filled in.

## Decisions (with why)

- **One runs at a time, several can wait.** Starting B stops A without a question and without losing A's time.
- **No Pause.** Stop and Continue do the same with one button less.
- **No "move to Active" offer.** `DESIGN.md`: the app never guesses the next state.
- **The form shows only Stop while the timer runs.** Logging by hand beside a running timer would count the same time twice.
- **Logging on Today takes out a waiting timer** of the same task, for the same reason. One that still runs stays.
- **Start time, not a count**, so it goes on with the app closed. The clock can be set back; the time is then 0, not negative.
- **Over 10 hours it doesn't fill in the hours.** A fixed number, because the daily target needs requests and long days are normal.
- **No task text on the device**: that is only stored when the person turns on offline work. The line reads the title from Azure DevOps, or shows the number.
- **Reset removes timers. Clear local preferences keeps them**, because unlogged time is work, not a preference.

## Open questions

- A timer in another project keeps running but shows only when that project is open again.
- No reminder while the app is closed. That needs push notifications.

## Progress log

- 2026-12-27: Built.

## Verification evidence

- `npm run verify`: 304 unit tests. `npx playwright test`: 167 of 167, 4 of them in `e2e/task-timer.spec.ts`.
- 360px light, dark and 125% text, and 1280px: no sideways scroll, no cut text, no axe violations on My Work and Log time with a timer running, stopped and forgotten.
- Not tried: a real phone or a real project.
