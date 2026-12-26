# Blocked and overdue nudges

Size: S · Impact: medium

## Problem

Work gets stuck quietly: a task sits in progress for days, has no hours left but isn't closed, or is tagged blocked.

## Who it helps

Developers, and leads through the team board.

## Rough scope

- A short line on the card, such as "No hours left. Move it?", with the action beside it.
- At most one nudge per card, and it can be dismissed.
- The rules live in `src/core/domain` with tests.

## ADO APIs

None new: state, hours, tags and changed dates are already loaded.

## Open questions

- Which tag or field means blocked differs by team. The same question is open in [Standup summary](standup-summary.md).
