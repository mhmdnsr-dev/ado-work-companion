# Team board for leads

Size: M · Impact: medium

## Problem

The Everyone view shows all tasks, but not who is stuck or who has room for more.

## Who it helps

Team leads and scrum masters.

## Rough scope

- One row per person: what they're on, hours left, and how long since anything changed.
- Filters for no active task, nothing changed in 2 days, and over capacity.
- Tap a person to open the board filtered to them.

## ADO APIs

Existing iteration items and team members. Capacity comes from [Sprint capacity](sprint-capacity.md).

## Open questions

- It should help people, not rank them. Agree with the team on what it shows before building it.
