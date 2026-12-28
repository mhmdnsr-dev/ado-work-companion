# new-look

Branch: feat/new-look (one PR per step into it) · Started: 2026-12-28 · Status: shipped (2026-12-28)

## Goal

A completely new look with the same brand, phone first and around `@me`. **No feature or interaction of the live app may be lost.** If one is, say so at once.

## Decisions (with why)

- **Mockups first.** The owner chose the calm "colour field" look with a phone board that shows titles, after stronger colours felt tiring.
- **Palette "Sea"**, chosen from three made from scratch: colours beside the brand blue, calm, with stories easy to tell apart.
- **Eight story colours instead of five**, each with a symbol. The marks were picked by calculated distance for normal, protan and deutan sight, and from the state colours.
- **The same card for every task on My Work**, New ones too. After trying the new look, the owner replaced the one large task: uneven cards took room and told little. The order stays: the task being timed leads, else the latest in progress.
- **Hours left inside a ring of hours done**, as the Log time button, so the name gets the width.
- **Start timer is only in the ⋯ menu and in Log time**: a long state and four buttons don't fit on one line at 360px. It costs one more tap than before.
- **Left out, agreed by the owner**: the start of the description, which only tablets and desktops showed on the large card.
- **No "Up next" and "Resolved" headings** inside a story: each row now shows its state with its own shape.
- **Kept from the live app**: hours ring, floating dark tab bar, rounded corners and paddings, "Your sprint so far", swipes, typing more hours than the slider holds.
- **The phone app bar keeps the title "Sprint"**, with the sprint's name and dates on their own line. The mockup put the name in the bar, but a long one would be cut beside three buttons.
- **Rows on the phone board** go by state, in progress first, as on My Work.
- **Page headers stay neutral.** A story's colour belongs to the story, not the page.
- **A bar at the top replaces the desktop sidebar**, so the board gets the width. The connection details moved from the bar to the account button.
- **Board slots fill to their full height with the Done colour**, instead of a thin line at the bottom. Resolved stays amber, chosen by the owner.
- **Progress has no task list**, only the counts and a button to the Board, which shows the same tasks. Opening a task from Progress takes one more tap.
- **Several members in Sprint scope**, as a list to tick. Showing one other person now takes two taps (tick them, untick me). Nobody ticked is everyone.
- **Each of a team's own states has its own sign** (`stateKind`), found by words in its name. A real User Story had eleven states and ten of them looked the same. Resolved changed from a pause sign to a ringed tick, so that On Hold could have the pause sign.
- **The Task icon is a hammer**, chosen from four. The first one looked like a tick box, and the clipboard wasn't liked.
- **Inbox**: messages first, "Waiting for your reply" on top, not grouped by story.

- **What a change reloads is in one table** (`RELOADS` in `item-changes.ts`), not in each screen. The item from the save's answer goes into every loaded list. Lists that aren't reloaded are marked old, so they catch up when opened or on returning to the app.
- **After a status change the User Story reloads too**, because a team can let Azure DevOps move it by rule.
- **My own save is no news**: when the answer is the very next revision, nobody else changed the item, so its history and comments aren't read again. Otherwise they are.

## Open questions

None.

## Progress log (dated)

- 2026-12-28: step 1, foundation: tokens, `StoryMark`, icons with a colour per job, `AppTopbar`, `AccountMenu`. Layouts of the screens are unchanged; they follow in their own steps.
- 2026-12-28: step 2, My Work: `MyWork.current`, `BusyTask`, state shapes, type names in rows.
- 2026-12-28: step 3, Sprint: `MapRow` with titles and a state track, `ViewTabs`, desktop columns in `StoryFolder`. `StoryHeading` is gone.
- 2026-12-28: step 4, task screen: neutral header with Follow, the task inside its `StoryFolder`, pale bubbles. `StateButton` is shared with My Work.
- 2026-12-28: step 5, Inbox and Search: messages by whether they wait for a reply, `ViewTabs`, quick filters. `groupInboxByStory` is gone.
- 2026-12-28: step 6, everything else: `SearchField`, `ViewTabs` in My week, own icons in Settings and the Today sheet, equal field text, larger switch, README and home page pictures.
- 2026-12-28: step 7, faster saves: `useItemChanges`, `placeItem`, histories read once per revision, request limits in e2e. The `onUpdated` and `onChanged` props are gone.
- 2026-12-28: step 8, ideas for later: the app compared with a developer's day on the Azure DevOps site, and six missing jobs stored in `next-features-can-we-add/`.
- 2026-12-28: step 9, one card: `TaskCard`, `HoursRing` and `Ring` replace `CurrentTask`, `BusyTask` and `TaskRow`; the hammer.
- 2026-12-28: step 10, Sprint: `MemberPicker`, `sprint-people.ts`, `SprintTasks` (replaces `SprintItems`), `TickBox`, filled slots in `MapRow`.
- 2026-12-28: step 11, from the owner's check on real data: signs for custom states, and the team's own type icons on the task screen, Child items, Inbox and Today, which had never used them.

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

Step 3, 2026-12-28:

- Types, lint, format and 381 unit tests pass. The new state blocks are in the contrast test: text at least 4.5:1. Playwright, Chromium: all 244 pass. Firefox and WebKit run on GitHub.
- axe on Board (me and Everyone, with a task chosen) and Progress, at 360, 412, 768 and 1280px, light and dark, and at 360px with 200% text: nothing found. Targets at least 44px, no sideways scroll.
- Not run: Lighthouse, because it needs mocked data. Not tried on a real phone or with real Azure DevOps data.

Step 4, 2026-12-28:

- Types, lint, format and 381 unit tests pass. Playwright, Chromium: all 245 pass, 1 of them new. Firefox and WebKit run on GitHub.
- **Goal met**: with a 3-line title and a 3-line description, the Comments heading ends 603px down at 360×800, and the comment box starts at 728px.
- axe on a task, a log of too many hours, the story's comments and a story, at 360, 412, 768 and 1280px, light and dark, and at 360px with 200% text: nothing found.
- Not run: Lighthouse, because it needs mocked data. Not tried on a real phone or with real Azure DevOps data.

Step 5, 2026-12-28:

- Types, lint, format and 383 unit tests pass. Playwright, Chromium: all 246 pass, 1 of them new. Firefox and WebKit run on GitHub.
- axe on Mentions, Following, the empty search box and search results, at 360, 412, 768 and 1280px, light and dark, and at 360px with 200% text: nothing found. Targets at least 44px, no sideways scroll.
- **Left out**: how many wait for me per story, and a story's number of comments in the Inbox. The story still opens at its comments in one tap.
- Not run: Lighthouse, because it needs mocked data. Not tried on a real phone or with real Azure DevOps data.

Step 6, 2026-12-28:

- Types, lint, format and 383 unit tests pass. Playwright, Chromium: all 246 pass; the 200% text test now also covers the filters sheet, where two buttons overlapped. Firefox and WebKit run on GitHub.
- Queries, an open query, Settings, setup, Help, a guide, the home page, offline, the menu, Today, Standup, My week, new work item, filters, Move to, quick add, templates and the template editor, at 360 and 1280px, light and dark, and at 360px with 200% text: axe finds nothing, no sideways scroll.
- All 27 README pictures and 8 home page pictures remade from made-up data and looked at.
- Lighthouse, mobile, home page and Help: Accessibility 100, Best Practices 100. Not run on the signed-in pages, because they need mocked data. The crash screen didn't change and wasn't pictured. Not tried on a real phone or with real Azure DevOps data.

Step 7, 2026-12-28, counted on made-up data with "Keep my work on this device" on:

| Action                       | Requests before | Now |
| ---------------------------- | --------------- | --- |
| Status, from My Work         | 13              | 3   |
| Status, on a task            | 15              | 4   |
| Hours, from My Work          | 13              | 4   |
| Hours, on a task             | 15              | 4   |
| Hours on two tasks, in Today | 19              | 6   |
| Comment on a task            | 16              | 5   |
| Comment on its User Story    | 14              | 5   |
| New task from the board      | 15              | 7   |

- The message came about 640 ms after the save with answers of 150 ms, because it waited for the lists. Now about 40 ms: the e2e test holds every reload back until the message shows.
- Opening a screen asks as much as before: 20 for My Work, 27 for a task, 18 for Sprint, 8 for the Inbox, 10 for Search. Limits keep it there.
- Types, lint, format and 400 unit tests pass, 17 of them new. Playwright, Chromium: all 256 pass, 10 of them new. Firefox and WebKit run on GitHub.
- Not tried with real Azure DevOps data. The rows now rely on the save's answer holding all of the item's fields: check that on a real task before the release.

Step 9, 2026-12-28:

- Types, lint, format and 397 unit tests pass (3 fewer: the description preview's went with it). Playwright, Chromium, all 256: 255 passed in the last full run. The other, a new test, measured the test browser's scrollbar; it passes since that test was corrected, with the app unchanged. Firefox and WebKit run on GitHub.
- axe on My Work at 360, 412, 768 and 1280px, light and dark, and at 360px with 200% text: nothing found. Targets at least 44px, no sideways scroll.
- Tasks in full view with demo data and long titles: 4 at 360×800 (was 3), 5 at 412×915. "Ready for UAT" and the three buttons fit on one line at 360px.
- **Fixed on the way**: the ⋯ menu closed at once when opened while a message with Undo had the focus.
- The word "Task" or "Bug" is no longer written on a My Work card, only its icon and its accessible name. Selecting still shows the word.
- Not run: Lighthouse, because it needs mocked data. Not tried on a real phone or with real Azure DevOps data.

Step 10, 2026-12-28:

- Types, lint, format and 401 unit tests pass. Playwright, Chromium: all 259 pass, 3 of them new. Firefox and WebKit run on GitHub.
- axe on Board and Progress, for me and for three people, and on Sprint scope, at 360, 412, 768 and 1280px, light and dark, and at 360px with 200% text: nothing found. Targets at least 44px, no sideways scroll.
- Not run: Lighthouse, because it needs mocked data. Not tried on a real phone, with real Azure DevOps data, or with a team too large for one screen.

Step 11, 2026-12-28:

- Types, lint, format and 416 unit tests pass, 15 of them new. Playwright, Chromium: all 263 in the run pass, with 2 new tests in `type-and-state-icons.spec.ts`. Firefox and WebKit run on GitHub.
- Looked at a story with Child items and at Move to with twelve states, at 360px, light and dark.
- Not tried with real Azure DevOps data since the change, or on a real phone. Lighthouse not run.

Before the merge into `development`, 2026-12-28: the owner tried it with real Azure DevOps data and on their phone, and said both went well. That covers one real save with Undo.
