# board-story-groups

Branch: fix/board-story-groups · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

Feedback: on the board, a User Story looked like a task, its tasks didn't read as a group, and light mode on a computer strained the eyes.

## Decisions (with why)

- **One panel per story, with a tinted band across the top.** Before, the story was small text on the page background in its own column.
- **A soft tint, not ink.** My Work has one ink band on screen; the board would have ten, which is tiring again.
- **The story column is gone**, so cards are wider and titles wrap less.
- **Fewer strong colours:** no hours bar on finished cards, a grey Move icon until hover, no dashed empty boxes.
- **Phones get the same band**, with the tasks under it as before.
- **The page's main area no longer scrolls on its own** (`overflow-y-auto` removed in `app-shell.tsx`). The window was already doing the scrolling, and the leftover setting stopped the column names from sticking.

## Verification evidence (2026-12-27)

- `npm run verify`: 222 unit tests pass. `npm run test:e2e`: 135 pass, including a new check that column names stay in view.
- axe: no violations; no small touch targets or sideways scroll at 360 (light, dark, 125% text), 1024, 1280 (light, dark, 125% text) and 1920, with long titles.
- Not run: Lighthouse, a physical phone, the real project.
