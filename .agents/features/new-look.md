# new-look

Branch: feat/new-look (one PR per step into it) · Started: 2026-12-28 · Status: in progress

## Goal

A completely new look with the same brand, phone first and around `@me`. **No feature or interaction of the live app may be lost.** If one is, say so at once.

## Decisions (with why)

- **Mockups first.** The owner chose the calm "colour field" look with a phone board that shows titles, after stronger colours felt tiring.
- **Palette "Sea"**, chosen from three made from scratch: colours beside the brand blue, calm, with stories easy to tell apart.
- **Eight story colours instead of five**, each with a symbol. The marks were picked by calculated distance for normal, protan and deutan sight, and from the state colours.
- **One large task on My Work**, the others in progress compact with one-tap buttons.
- **Kept from the live app**: hours ring, floating dark tab bar, rounded corners and paddings, "Your sprint so far", swipes, typing more hours than the slider holds.
- **Page headers stay neutral.** A story's colour belongs to the story, not the page.
- **A bar at the top replaces the desktop sidebar**, so the board gets the width. The connection details moved from the bar to the account button.
- **The Task icon is a clipboard**: the old one looked like a tick box.
- **Inbox**: messages first, "Waiting for your reply" on top, not grouped by story.

## Open questions

- A running timer's task always the large one? Proposed, not answered.

## Progress log (dated)

- 2026-12-28: step 1, foundation: tokens, `StoryMark`, icons with a colour per job, `AppTopbar`, `AccountMenu`. Layouts of the screens are unchanged; they follow in their own steps.

## Verification evidence (commands run, scores, screenshots)

Step 1, 2026-12-28:

- `npm run verify`: passes, 372 unit tests. Every text pair of the new colours is at least 4.5:1.
- Playwright, Chromium: all tests pass, 4 of them new (`desktop-bar.spec.ts`). Firefox and WebKit run on GitHub.
- axe on My Work, a task, Inbox, Search, Sprint, Queries, Settings and Help, at 360 and 1280px, light and dark: nothing found.
- Lighthouse, mobile, Help and Settings: Accessibility 100, Best Practices 100. The signed-in pages need mocked data, so axe covered them.
- Looked at 360, 768 and 1280px, light and dark. Not tried on a real phone or with real Azure DevOps data.
