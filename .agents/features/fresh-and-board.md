# fresh-and-board

Branch: one per step · Started: 2026-12-26 · Status: shipped (2026-12-26)

## Goal

Make the app as handy as the Azure DevOps board on a phone, freshen the colours, redraw the brand, and keep the code easy to change.

## Decisions (with why)

- **Steps, one PR each:** code structure, colours, brand, sprint board, quick add, app shortcuts, README, ideas and release.
- **500 lines per file, enforced by ESLint, tests included.** Six files were over it, up to 847 lines.
- **Colours:** a few accents with one job each. Blue stays the action colour and backgrounds stay calm.
- **Chosen 2026-12-26 from the mockups:** set 1 (mint, coral, sun) and icon C (the A with a tick).
- **Board inside the Sprint tab**, not a fifth tab: it's the same sprint, seen another way.
- `src/features/dashboard` is now `src/features/sprint`, the name people see.

## Open questions

None.

## Progress log (dated)

- 2026-12-26: Code structure done. Removed the unused `features/projects` screens, `ui/checkbox`, unused barrel files, the `cmdk` dependency, and an old screenshot in `public/docs`.
- 2026-12-26: Structure merged (#55). Fresh colours done (#56). Brand done (#57): icon C, one SVG source. Sprint board done (#58). Quick add done (#59). App shortcuts done (#60). README done (#61). Ideas sorted, release checks done.

## Verification evidence (commands run, scores, screenshots)

### Code structure (2026-12-26)

- `npm run verify` (140 unit tests, only moved) and `npm run test:e2e` (70/70, specs unchanged).
- 68 screenshots before and after (17 views, phone and desktop, light and dark): 60 identical, 8 differ only in clock times.
- A 501-line file fails lint.

### Fresh colours (2026-12-26)

- axe on 17 views, phone and desktop, light and dark: 0 violations. No horizontal overflow.
- `npm run verify` and `npm run test:e2e` pass, with a new test for the hours bar and the reply tag.

### Brand (2026-12-26)

- Rendered with Playwright's Chromium instead of `sharp`: the name needs the app's typeface, and it saves a dependency. The font file in `brand/` is used only by that script.
- Viewed at 16, 32, 48, 96 and 120px, on white and black, in round and square masks.

### Sprint board (2026-12-26)

- The items and the burndown history are now separate requests, so a chart failure no longer hides the sprint.
- Sprints over 200 items were asked for in one request, past the ADO limit. They now load in batches.
- Side-by-side columns start at 1280px: below that, five columns next to the sidebar leave under 150px per card.
- axe on the board (me, everyone, move sheet), phone and desktop, light and dark: 0 violations.
- Not tried yet: a real sprint, a real move, and swipes on a physical phone.

### Quick add (2026-12-26)

- The task is assigned by account name (from ADO's connection data), because two people can share a display name.
- Hours go to Remaining Work, and to Original Estimate only if the project's Task type has that field (Scrum doesn't).
- `autoFocus` fails in a sheet opened over another sheet, so `ActionSheet` takes an `initialFocus`.
- axe on the sheet, phone and desktop, light and dark: 0 violations.
- Not tried yet: creating a real task (needs the user's permission).

### App shortcuts (2026-12-26)

- Every shortcut in the manifest is opened in a test, from its own link.
- The timesheet waits for the tasks, so a cold start never says there's nothing to log on.
- Not tried yet: pressing and holding the icon on a real phone. Installed apps pick up new shortcuts when the browser refreshes the manifest, which can take a day or more.

### README (2026-12-26)

- Pictures come from `npm run docs:screenshots` with a fixed clock, so a rerun only changes what really changed. All were looked at one by one: made-up data only, apart from the app's own public author credit in the footer.
- Token, hosting and environment details moved to `docs/security.md` and `docs/hosting.md`.

### Release checks (2026-12-26)

- Lighthouse mobile on 9 screens with mocked data (My Work, task, timesheet, board, progress, Inbox, Search, Settings, Help): Accessibility 100 and Best Practices 100 on each. This is the first run on signed-in screens.
- A `reading 'waiting'` console error shows up only when Playwright blocks service workers. Allow them when running Lighthouse.
- Known and left: `label-content-name-mismatch` (scored 0 weight). Some buttons' spoken names word the visible text differently, such as "0 of 8 hours" for "0 of 8 h".
- Cloudflare build from a clean clone, served with `wrangler dev`: pages 200, old routes redirect with the query kept, dev sign-in 404, proxy without a token 401, CSP present.

### After the release (2026-12-26)

- Live site checked: new icon, sharing image and shortcuts are up, old routes redirect, dev sign-in 404, proxy without a token 401.
- The board was opened on a real project, read-only. It started on the first team in the list, which the person wasn't on, so it showed someone else's sprint. It now starts on the team whose sprint holds most of their recent work (`pickDefaultTeam`).
- ADO still calls a team's last sprint "current" after it ends, so the choice goes by dates.
- Only a team the person picks is remembered. Older versions saved the automatic one the same way, so that saved value is ignored once.
- Still not tried: a real move, creating a real task, and swipes or icon shortcuts on a physical phone.
