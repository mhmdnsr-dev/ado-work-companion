# follow

Branch: feat/follow · Started: 2026-12-26 · Status: shipped (2026-12-27)

## Goal

Follow and unfollow any work item from the app, so its news reaches the Inbox.

## Decisions (with why)

- **Azure DevOps' own follow**, not a list on the device: the website shows it, and `@Follows` (the Inbox's Following tab) reads it. The user accepted that emails come with it.
- **It's a notification subscription** with an `Artifact` filter. Microsoft documents creating one, but not that it equals the Follow button. Checked on a real project, read-only: the items in these subscriptions and in `@Follows` were exactly the same.
- **Reads the list again before each change**, so following twice doesn't make two subscriptions, and unfollowing uses the current ID.
- **The email note is in every "Following" toast**, not only the first: it's one short line, and needs no setting to remember it.
- **No permission**: the button stays, and tapping it says what the token needs.

## Open questions

- None.

## Tried for real (2026-12-27)

With the user's permission, one task was followed and unfollowed. The token in use was allowed to do both, `@Follows` listed the item straight away, and the earlier follows were left as they were. It showed one bug: the button kept saying Follow after following, until the page was opened again. The app now relies on the filter it sent, not the one in the answer. The fix is tested with mocks only.

## Verification evidence (2026-12-26)

- `npm run verify` (194 unit tests) and `npm run test:e2e` (117 of 117).
- axe on the task screen at 360 and 1280px, light and dark: 0 violations. The open row menu reports one "region" note, like every menu that isn't modal.
- 360x800, and 125% text.
