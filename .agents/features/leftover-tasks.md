# leftover-tasks

Branch: feat/leftover-tasks · Started: 2026-12-26 · Status: shipped (2026-12-26)

## Goal

Keep unstarted tasks in Up next when their sprint ends before anyone has moved them.

## Decisions (with why)

- **Only the last ended sprint that has unstarted tasks of mine**, and only for 14 days, so Up next doesn't fill up with old work. Teams end sprints on different days, so another team's later sprint doesn't count.
- **Marked "From Sprint 3"**, because the task still needs moving to the new sprint in ADO. The app doesn't move it by itself.
- They count in Up next's hours, and in the timesheet's main list.

## Verification evidence (2026-12-26)

- `npm run verify` (169 unit tests) and `npm run test:e2e` (102 of 102).
- axe on My Work, 360px light and dark and 1280px: 0 violations.
- Real project, read-only: a task left from a sprint that ended on December 22 shows in Up next.
- The mocked "future" sprint had fixed dates that had passed. Mock sprints now move with today.
