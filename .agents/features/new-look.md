# new-look

Branch: feat/new-look (one PR per step into it) · Started: 2026-12-28 · Status: in progress

## Goal

A completely new look with the same brand, phone first and around `@me`. **No feature or interaction of the live app may be lost.** If one is, say so at once.

## Decisions (with why)

- **Mockups first.** The owner chose the calm "colour field" look with a phone board that shows titles, after stronger colours felt tiring.
- **Palette "Sea"**, chosen from three made from scratch: colours beside the brand blue, calm, with stories easy to tell apart.
- **Eight story colours instead of five**, each with a symbol. The marks were picked by calculated distance for normal, protan and deutan sight, and from the state colours.
- **One large task on My Work**, the others in progress compact with one-tap buttons.
- **A running timer decides the large task**, agreed on 2026-12-28. Otherwise the order is as before.
- **No "Up next" and "Resolved" headings** inside a story: each row now shows its state with its own shape.
- **Kept from the live app**: hours ring, floating dark tab bar, rounded corners and paddings, "Your sprint so far", swipes, typing more hours than the slider holds.
- **Page headers stay neutral.** A story's colour belongs to the story, not the page.
- **A bar at the top replaces the desktop sidebar**, so the board gets the width. The connection details moved from the bar to the account button.
- **The Task icon is a clipboard**: the old one looked like a tick box.
- **Inbox**: messages first, "Waiting for your reply" on top, not grouped by story.

## Open questions

None.

## Progress log (dated)

- 2026-12-28: step 1, foundation: tokens, `StoryMark`, icons with a colour per job, `AppTopbar`, `AccountMenu`. Layouts of the screens are unchanged; they follow in their own steps.
- 2026-12-28: step 2, My Work: `MyWork.current`, `BusyTask`, state shapes, type names in rows.

## Verification evidence (commands run, scores, screenshots)

Step 1, 2026-12-28:

- `npm run verify`: passes, 372 unit tests. Every text pair of the new colours is at least 4.5:1.
- Playwright, Chromium: all tests pass, 4 of them new (`desktop-bar.spec.ts`). Firefox and WebKit run on GitHub.
- axe on My Work, a task, Inbox, Search, Sprint, Queries, Settings and Help, at 360 and 1280px, light and dark: nothing found.
- Lighthouse, mobile, Help and Settings: Accessibility 100, Best Practices 100. The signed-in pages need mocked data, so axe covered them.
- Looked at 360, 768 and 1280px, light and dark. Not tried on a real phone or with real Azure DevOps data.

Step 2, 2026-12-28:

- Types, lint, format and 380 unit tests pass, 8 of them new. Playwright, Chromium: all 244 pass, 2 of them new. Firefox and WebKit run on GitHub.
- axe on My Work at 360, 412, 768 and 1280px, light and dark, and at 360px with 200% text: nothing found. Every button and link is at least 44px, and nothing scrolls sideways.
- **The goal of the large task plus 4 rows at 360×800 was not met**: with demo data and long titles, 3 tasks show in full and a fourth in part. At 412×915 it's 5.
- Not run: Lighthouse on this page, because it needs mocked data. Not tried on a real phone or with real Azure DevOps data.
