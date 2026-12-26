# pinned-items

Branch: feat/pinned-items · Started: 2026-12-26 · Status: shipped (2026-12-26)

## Goal

Get back to the same few items, such as a User Story someone else owns, without searching each time.

## Decisions (with why)

- **At the top of Search, only while the box is empty.** That's where people go to find an item again. Searching puts them away.
- **Pin from the item's menu**, unpin there or on the row (with Undo). A pin button on every row would crowd a phone.
- **Kept on the device as IDs**, per organization and project. Following the item in ADO would reach other devices, but it sends notifications.
- **"Opened in this app" and "Recent activity" are different lists.** ADO's list (`@MyRecentActivity`) is documented as items viewed or updated, so the old note "changed lately" was wrong and the heading was renamed. An item shows only in the first list it fits.
- **A pin whose item is gone says so**, because a silently shorter list looks like a bug.

## Open questions

- Microsoft documents `@MyRecentActivity` as supported only in the web portal. It works through the REST API today, but could stop. Opened items would still work.

## Verification evidence (2026-12-26)

- `npm run verify` (176 unit tests) and `npm run test:e2e` (106 of 106).
- axe on Search, empty and with pins, 360 and 1280px, light and dark: 0 violations. With the item menu open there is one moderate "region" note, about the shared menu component.
- Real project, read-only: pinned one item and opened another, in a throwaway browser profile.
