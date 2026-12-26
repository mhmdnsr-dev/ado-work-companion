# fresh-and-board

Branch: one per step · Started: 2026-12-26 · Status: in progress

## Goal

Make the app as handy as the Azure DevOps board on a phone, freshen the colours, redraw the brand, and keep the code easy to change.

## Decisions (with why)

- **Steps, one PR each:** code structure, colours, brand, sprint board, quick add, app shortcuts, README, ideas and release.
- **500 lines per file, enforced by ESLint, tests included.** Six files were over it, up to 847 lines.
- **Colours:** a few accents with one job each. Blue stays the action colour and backgrounds stay calm.
- **Board inside the Sprint tab**, not a fifth tab: it's the same sprint, seen another way.
- `src/features/dashboard` is now `src/features/sprint`, the name people see.

## Open questions

- Which accent set and which icon: waiting for the choice from the mockups.

## Progress log (dated)

- 2026-12-26: Code structure done. Removed the unused `features/projects` screens, `ui/checkbox`, unused barrel files, the `cmdk` dependency, and an old screenshot in `public/docs`.

## Verification evidence (commands run, scores, screenshots)

### Code structure (2026-12-26)

- `npm run verify` (140 unit tests, only moved) and `npm run test:e2e` (70/70, specs unchanged).
- 68 screenshots before and after (17 views, phone and desktop, light and dark): 60 identical, 8 differ only in clock times.
- A 501-line file fails lint.
