# browse-items

Branch: feat/browse-items · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

The arrow on an opened item closed it. People go from a task to its User Story to another task, and expect the arrow to go back one step.

## Decisions (with why)

- **Browser history, not our own list** (user). Opening an item already added an entry; only the arrow ignored it. Each entry holds its depth in `history.state`, next to what Next.js keeps there.
- **The first item shows a cross**, because nothing is before it but the page.
- **Closing goes back past every item** instead of replacing the last one, so Back doesn't walk through closed items afterwards. An item opened by a link has no page before it, so there the address is replaced, as before.
- **Close all items** is in the menu from the second item on: on a phone there is no outside to tap.
- **Opening another item asks about unsaved details.** Before, it dropped them without a word.

## Open questions

- Going back starts at the top of the item, not where it was left.

## Progress log

- 2026-12-27: Built.

## Verification evidence

- `npm run verify`: 304 unit tests. `npx playwright test`: 172 of 172, 4 of them in `e2e/browse-items.spec.ts`.
- 360px light, dark and 125% text, and 1280px: no sideways scroll, no cut text, no axe violations on the first and second item. With the ⋯ menu open, axe notes that the menu sits outside a landmark.
- Not tried: a real phone's Back button or gesture.
