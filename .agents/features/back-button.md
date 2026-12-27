# back-button

Branch: feat/back-closes-sheets · Started: 2026-12-27 · Status: in progress

## Goal

One rule for the whole app: Back closes what opened last. Before, Back skipped every sheet and changed the page behind it, or left the app, and typed text was lost.

## Decisions (with why)

- **Browser history is the only source** (user). `src/lib/back-stack.ts` adds a step for everything open over a page and takes it out when it closes another way. No second list decides anything.
- **It lives in the `ui` primitives** (`Sheet`, `Dialog`, `Popover`, `DropdownMenu`, `Select`), so a new screen gets it without code.
- **The step is added after React is done**, so one sheet replacing another changes nothing.
- **Refusing is allowed.** A sheet that stays open, to ask or because it is saving, gets its step back.
- **Navigation waits for closing** (`afterClosing`): going back is asynchronous and would cancel it. Links are caught in `BackStack`.
- **Standup, My week and a task open on top of Today**, instead of replacing it, so Back returns there with the hours still filled in.
- **Typed text asks first**, however the sheet is closed: Today, Standup, My week, Add tasks, New work item, templates, a task's Details. Copying or sharing counts as kept. Replies and comments are saved as drafts, so they don't ask. Log time doesn't: it is one number.

## Open questions

- Second pull request: tabs. Inbox, Search and Sprint go back to My Work, and My Work leaves the app.
- Browsers may skip steps added without a tap. Pressing Back twice without touching the page, once a question shows, needs a real phone.

## Progress log

- 2026-12-27: Built the sheets part.

## Verification evidence

- `npm run verify`: 304 unit tests. `npx playwright test`: 183 of 183, 11 of them in `e2e/back-button.spec.ts`. Those and `browse-items` repeated 6 times: 90 of 90.
- Found on the way: creating an item on Settings stayed on Settings in 8 of 24 runs, because the form closed after the app moved on. 24 of 24 after closing it first.
- Standup over Today and the question, at 360px light, dark and 125% text, and 1280px: no sideways scroll, no cut text, no axe violations.
- Not tried: a real phone's Back button or gesture, Safari, Firefox.
