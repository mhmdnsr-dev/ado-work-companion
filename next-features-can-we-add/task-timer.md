# Task timer

Size: M · Impact: high

## Problem

Hours are logged from memory at the end of the day, so they are guesses.

## Who it helps

Anyone who logs hours on tasks.

## Rough scope

- Start and Stop on a task. One timer at a time; the running one shows in the app bar.
- Stopping fills in the log time form, rounded to a quarter of an hour. Nothing is saved without a tap.
- It stores the start time, not a running count, so it survives closing the app.
- A forgotten timer asks what to do when it ran past the working day.

## ADO APIs

None new. Saving uses the current log time flow, offline included.

## Open questions

- Should starting a timer also offer to move the task to Active?
- Pause for a break, or stop and start again?
