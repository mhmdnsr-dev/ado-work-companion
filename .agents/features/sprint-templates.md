# sprint-templates

Branch: feat/sprint-templates · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

At the start of a sprint, add the tasks a story always needs in one go, and see whether they fit in my time.

## Decisions (with why)

- **A template is plain text**, one task per line ("Write the tests 2h"). It's the quickest to type on a phone, and copy and paste replaces export and import screens.
- **"Add my tasks from a sprint"** appends them to the text, to trim there. Hours are the original estimate, or else what the task took.
- **Kept on the device**, for every project. "Clear local preferences" leaves them alone, because people wrote them.
- **Sprint choice is the team's running or next one.** The story's own sprint is chosen first.
- **Between sprints**, Azure DevOps still calls the last sprint current. It stays offered, with a line saying it has ended. Found on a real project.
- **Same title under the story** starts unticked instead of blocked: some tasks do repeat.
- **Created one at a time**, so they keep their order. What fails stays ticked with its reason, and trying again never repeats the others.
- **No undo.** It would delete work items, which many people may not do in Azure DevOps.

## Open questions

- None.

## Verification evidence (2026-12-27)

- `npm run verify` (222 unit tests, 15 new) and `npm run test:e2e` (135 of 135, 4 new).
- 360 and 1280px, light and dark, and 125% text: nothing overflows, tap targets are at least 44px, axe finds 0 violations.
- Real project, read-only: the sprint, its open stories, and the check for existing titles load. No task was created there.
- Lighthouse not run.
