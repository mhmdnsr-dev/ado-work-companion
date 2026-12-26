# Sprint capacity for a team

My own capacity shipped in 2026-12 ("Your hours" in Sprint > Progress). What's left is the team view.

Size: M · Impact: medium

## Problem

The Sprint tab shows the board and burndown, but not whether my remaining hours fit in the days left. People find out they're over capacity at the end of the sprint.

## Who it helps

Developers planning their own sprint, and leads checking the team.

## Rough scope

- Read the team's capacity per person (hours per day, days off) for the current iteration.
- A team view at `md` and up (a table of people, capacity, assigned remaining); on phones, a list of people with one meter each.
- Follow the `dataviz` skill for the meter, consistent with the Sprint charts.

## ADO APIs

Existing: `listIterationCapacities`, `listTeamDaysOff`, `listTeamIterations`, `getIterationWorkItems`.

## Open questions

- Many teams never fill in capacity. What's the fallback: a default hours-per-day setting?
