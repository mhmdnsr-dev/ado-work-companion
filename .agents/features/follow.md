# follow

Branch: feat/follow · Started: 2026-12-26 · Status: in progress

## Goal

Follow and unfollow any work item from the app, so its news reaches the Inbox.

## Decisions (with why)

- **Azure DevOps' own follow**, not a list on the device: the website shows it, and `@Follows` (the Inbox's Following tab) reads it. The user accepted that emails come with it.
- **It's a notification subscription** with an `Artifact` filter. Microsoft documents creating one, but not that it equals the Follow button. Checked on a real project, read-only: the items in these subscriptions and in `@Follows` were exactly the same.
- **Reads the list again before each change**, so following twice doesn't make two subscriptions, and unfollowing uses the current ID.
- **The email note is in every "Following" toast**, not only the first: it's one short line, and needs no setting to remember it.
- **No permission**: the button stays, and tapping it says what the token needs.

## Open questions

- Following and unfollowing for real hasn't been tried. Reading worked with today's token; writing may need Notifications (read and write).

## Verification evidence (2026-12-26)

- `npm run verify` (194 unit tests) and `npm run test:e2e` (117 of 117).
- axe on the task screen at 360 and 1280px, light and dark: 0 violations. The open row menu reports one "region" note, like every menu that isn't modal.
- 360x800, and 125% text.
