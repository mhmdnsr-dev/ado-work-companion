# back-button

Branch: feat/back-closes-sheets, feat/back-tabs, fix/back-on-question · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

One rule for the whole app: Back closes what opened last. Before, Back skipped every sheet and changed the page behind it, or left the app, and typed text was lost.

## Decisions (with why)

- **Browser history is the only source** (user). `src/lib/back-stack.ts` adds a step for everything open over a page and takes it out when it closes another way. No second list decides anything.
- **It lives in the `ui` primitives** (`Sheet`, `Dialog`, `Popover`, `DropdownMenu`, `Select`), so a new screen gets it without code.
- **The step is added after React is done**, so one sheet replacing another changes nothing.
- **Refusing is allowed.** A sheet that stays open, to ask or because it is saving, goes forward to its own step again. It adds none: browsers skip steps added without a touch, and with them the whole app. So a question that Back opened has no step until the next touch, and takes the next Back for itself.
- **Navigation waits for closing** (`afterClosing`): going back is asynchronous and would cancel it. Links are caught in `BackStack`.
- **Standup, My week and a task open on top of Today**, instead of replacing it, so Back returns there with the hours still filled in.
- **Typed text asks first**, however the sheet is closed: Today, Standup, My week, Add tasks, New work item, templates, a task's Details. Copying or sharing counts as kept. Replies and comments are saved as drafts, so they don't ask. Log time doesn't: it is one number.
- **Tabs on phones: at most one on top of My Work.** Leaving the app needs no trick: there is simply no step left. Each entry knows its distance from My Work (`fromHome`); when it is unknown, a tab replaces the page, which is always safe.
- **Computers keep a step per page** (user), as people expect from a website.
- **Menu pages go back to where they were opened** (user).

## Open questions

- Someone who starts on Inbox from a link has no My Work before it, so Back leaves the app there. Adding one without a tap is what browsers skip.
- Jumping to a section on Help adds a step of its own, so **Home** after that adds a My Work on top.

## Progress log

- 2026-12-27: Built the sheets part (#129), then the tabs.
- 2026-12-27: Live (#130). On a real phone everything worked except Back twice on edited text, which closed the app. Fixed by going forward instead of adding steps.

## Verification evidence

- `npm run verify`: 304 unit tests. `npx playwright test`: 183 of 183, 11 of them in `e2e/back-button.spec.ts`. Those and `browse-items` repeated 6 times: 90 of 90.
- Found on the way: creating an item on Settings stayed on Settings in 8 of 24 runs, because the form closed after the app moved on. 24 of 24 after closing it first.
- Standup over Today and the question, at 360px light, dark and 125% text, and 1280px: no sideways scroll, no cut text, no axe violations.
- Not tried: Safari, Firefox.
- Tabs: `npx playwright test`: 191 of 191, 8 of them in `e2e/back-tabs.spec.ts`.
- Back twice on edited text: reproduced and fixed with the browser's own Back button in a real Chromium window (Xvfb). **Playwright can't show this bug:** `page.goBack()` never skips steps, and `page.evaluate()` and Alt+Left count as a touch. `npx playwright test`: 192 of 192.
- On a real phone, with the installed app (user, 2026-12-27): tabs, sheets, menu pages and leaving the app work, and after #133 so does Back twice on edited text.
