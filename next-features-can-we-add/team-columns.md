# Team columns on the board

Size: M · Impact: medium

## Problem

Teams can rename and add columns on their ADO taskboard. Ours groups by state category, so the two can look different.

## Who it helps

Teams with their own columns, such as "Ready for UAT".

## Rough scope

- Read the team's columns and use their names and order.
- Fall back to today's four groups when the team hasn't changed them, or they can't be read.

## ADO APIs

Work `taskboardcolumns` and `taskboardworkitems` for the iteration. New for the app; check how they behave before starting.

## Open questions

- More than five columns won't fit the phone's switch. Scroll it, or group the extra ones?
