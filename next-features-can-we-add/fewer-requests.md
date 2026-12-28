# Fewer requests

**Problem:** after a change, the app reloads more than the change could affect. One status change on My Work makes 12 requests to Azure DevOps, and about 5 would do. The "moved to…" message also waits for all of them, so on a slow phone connection a finished save looks slow.

**Helps:** everyone, most of all on a phone away from Wi-Fi.

## What we know (measured 2026-12-28, made-up data)

One status change on My Work, with "Keep my work on this device" on:

| Requests | For                                        | Needed after a status change  |
| -------- | ------------------------------------------ | ----------------------------- |
| 1        | The save                                   | Yes                           |
| 3        | My tasks and their User Stories            | Yes                           |
| 3        | Hours today                                | No, it logs no hours          |
| 2        | New mentions, for the Inbox badge          | No                            |
| 1        | What changed since you last looked         | Could stay                    |
| 2        | The kept copy of the task and its comments | No, the save returns the task |

**Cause:** nine places in `src/features` mark everything under `workItems.all` as old, so every list on the screen reloads: My Work, Search, Sprint, Inbox (two), the offline queue, templates, creating an item and quick add. Only the status change was measured.

**Not a problem:** the browser's network list shows each read twice, because it passes through the service worker. The `_rsc` lines are Next.js refreshing links older than 5 minutes, about 290 bytes each.

## Rough scope

1. Measure first: requests for opening each screen, each action, and returning to the app. This changes nothing in the app.
2. One place that says what each kind of change reloads, so no screen decides for itself:

   | Change   | Reloads                      |
   | -------- | ---------------------------- |
   | Status   | The lists showing the task   |
   | Hours    | Those lists and Hours today  |
   | Comment  | That task's comments         |
   | New item | The lists it could appear in |

3. Show the message as soon as Azure DevOps confirms the save, and update the row from its answer.
4. Share tasks that are already loaded, instead of each list asking for the same ones.
5. Limit the requests per screen and action in the e2e tests, like `page-size.spec.ts` does for scripts.

**Watch out for old data:** Azure DevOps can change other fields by its own rules, and teammates edit the same tasks. Keep the refresh on returning to the app, and drop a reload only where the change can't affect that data. No design change.
