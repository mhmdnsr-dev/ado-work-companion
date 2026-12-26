# simpler-screens

Branch: feat/simpler-screens · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

Keep the look, show less at once. Nothing is removed without a new place for it.

## Decisions (with why)

- **New in the middle of the tab bar.** The floating button covered the hours of a row. The user chose this over a button in the page header, from a [mockup](https://claude.ai/artifact/Tm3QX4dNMzhDVCtvcWLAzQ): it's in reach of the thumb and on every screen. The form now lives in the shell (`CreateItemProvider`). From Settings, which shows no items, the new one opens in My Work.
- **Logging time on the task screen is one row**, not a form that opens on tap: that saves the same room without adding a tap.
- **Comment choices wait until you write.** Commenting on the User Story still takes two taps: the box, then the switch.
- **Desktop Search keeps its buttons.** There's room, so a menu would only hide them.
- **The task's ID and owner stay** as a small line under the title. The mockup left them out.
- **No pull to refresh of our own.** Android browsers already have the gesture, so a second one could clash. Every list keeps its Refresh.

## Open questions

- Not tried on a physical phone, especially the comment choices with the keyboard open.
- Lighthouse hasn't been run on these screens.

## Verification evidence (2026-12-27)

- `npm run verify` (195 unit tests) and `npm run test:e2e` (126 of 126, 5 new).
- My Work, the task screen and Search at 360x800 and 1280px, light and dark, and at 125% text on phones: nothing overflows, every phone tap target is at least 44px, axe finds 0 violations. The open list menu reports the "region" note that every non-modal menu does.
