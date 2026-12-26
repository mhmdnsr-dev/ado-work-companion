# my-work-redesign

Branch: one per slice (#43 to #52) · Started: 2026-12-26 · Status: shipped (2026-12-26, → main via #48 and #53)

## Goal

Put one person's day first: see my tasks, update hours and state, and comment on a task or its User Story. Replace a look the user found weak, especially in dark mode.

## Decisions (with why)

- **Tabs: My Work, Inbox, Search, Sprint**; Queries, Settings, and Help behind the profile button (user, 2026-12-26). Dashboard and Work Items both listed my tasks, and mentions were hidden in a tab.
- **Direction D with E's typeface** (user, 2026-12-26), from five mockups: https://claude.ai/artifact/MCxD5e3QDyCpR93o5DVWRf
- **This phase also adds** the Today timesheet and row quick actions. The other ideas stay in `next-features-can-we-add/`.
- **Slice 2 reuses the existing list** for My Work, Inbox, and Search, so every tab is useful before slices 3 and 7 rebuild them. Saved filters apply to Search only, so they can't hide someone's own tasks.
- **`--action` next to `--primary`**: the blue that works as a button on black is too dark as text.
- **Redirects are temporary (307)**, like the hosting ones: browsers cache permanent ones, which makes a rollback hard.
- **Started work from any sprint leads** (slice 3). On real data, 9 open items sat in no running sprint, so sorting by sprint alone would have hidden everything.
- **Several sprints can run at once** (6 on real data, one per team), so "current" is a set of paths, and a sprint's last day counts in full.
- **Log time has Undo**: it restores both hour fields, and clears one that was empty before.
- **Formatted descriptions are read-only in the app**, with a link to Azure DevOps. Our editor is plain text and would flatten them.
- **A small Markdown converter instead of a library**: 9 of 40 real long texts were Markdown, all simple. Its output goes through the same allowlist as HTML.
- **Typed comments are escaped** before sending. Until now "a < b" was sent as raw HTML and could lose text.
- **Swiping opens a sheet, never saves** (slice 5). Custom workflows have no obvious next state, and a stray swipe must not change anything.
- **Hours today come from revisions, not a new `updates` call** (slice 6). The plan named the updates API, but its length can't be known up front (link changes add entries without a revision), so reading backwards from the end is unreliable. Revisions can be, and the app already uses them.
- **`EVER [System.ChangedBy] = @Me` works on real ADO**, so items someone else touched after me still count.
- **Inbox shows the comment that names me, not the latest** (slice 7). On real data, 2 of 5 mentions had newer comments on top.
- **Search matches words, not the phrase.** On real data, "test api" found 0 titles as a phrase and 73 by word.
- **Search starts with my recent items** instead of the project's latest 100, which were mostly other people's.
- **Proxy limit per person** (slice 8): 240 requests a minute per token, plus 1,200 per IP address. It was 120 per address, which an office shares. The token is hashed before it's used as a key.
- **Favorites removed** (slice 8): the desktop-only panel linked to the same pages as the sidebar next to it.

## Open questions

- Next.js has no fallback metrics for Atkinson Hyperlegible Next, so text can shift slightly on the very first load.

## Progress log

- 2026-12-26: Slice 2 built: tokens, typeface, icons, tab bar, menu, sidebar, routes, redirects.
- 2026-12-26: Slice 2 merged (#45). Slice 3 built: focus cards, story groups, state and log time sheets. Project data and saves moved into shared hooks (`useProjectOptions`, `useWorkItemUpdate`).
- 2026-12-26: Slice 3 merged (#46). Slice 4 built: the task screen replaces the old sheet, quick update card, and comments panel.
- 2026-12-26: Slice 4 merged (#47). Release PR from `development` to `main` opened. Slice 5 built: row menu and swipes in My Work. Lists in Search, Inbox, and Sprint still use the tree, which slices 7 and 8 rebuild.
- 2026-12-26: Slices 1 to 4 released to `main` (#48); the live site answers and redirects correctly. Slice 5 merged to `development` (#49). Slice 6 built: hours ring, Today sheet, daily target.
- 2026-12-26: Slice 6 merged (#50). Slice 7 built: Inbox, Search, shared `WorkItemRow`. The old `work-items-view.tsx` (1,200 lines) is gone.
- 2026-12-26: Slice 7 merged (#51). Slice 8 built: Sprint, Queries, Settings, setup, Help, offline, and the per-person proxy limit.
- 2026-12-26: Slice 8 merged (#52). Slices 5 to 8 released to `main` (#53). The redesign is complete.

## Verification evidence

### Slice 2 (2026-12-26)

- `npm run verify` (93 unit tests); `npm run test:e2e`: 50/50, 4 of them new in `e2e/navigation.spec.ts`.
- axe (WCAG 2.1 AA) on 12 screens, in light and dark: 0 violations.
- Lighthouse mobile on /help and /settings: Accessibility 1.0, Best Practices 1.0. The signed-in screens were covered by axe only.
- 360px with long titles: no horizontal overflow, with mocked and real data.
- Real data, read-only: My Work, Inbox, Search, Sprint, and Queries load. Sprint got one 403, probably the optional Analytics permission, and still rendered.

### Slice 3 (2026-12-26)

- `npm run verify` (103 unit tests); `npm run test:e2e`: 56/56, 6 of them new in `e2e/my-work.spec.ts`.
- axe on 9 views, both sheets included, in light and dark: 0 violations. All targets on the new screen are at least 44px.
- 360px and 1280px with long, Arabic, and unestimated items: no overflow.
- Real data, read-only at 360px: all 9 open items shown (1 card, 8 under Other sprints, opened by itself). Both sheets open; no page errors.

### Real save test (2026-12-26, with the user's permission)

- On one task: a 0.5 h log saved; a save based on old hours was refused and nothing was overwritten; a save where only the revision had moved went through quietly; Undo restored both hour fields. The final values match the starting ones.
- ADO answers a failed `test /rev` with 412 (`TestPatchOperationFailedException`, VS403351).

### Slice 4 (2026-12-26)

- `npm run verify` (113 unit tests); `npm run test:e2e`: 57/57, including 7 for the task screen (one checks that scripts, handlers, and `javascript:` links in a description never run).
- axe on 7 views in light and dark: 0 violations. 360px and 1280px: no overflow.
- Real data, read-only: tasks, bugs, meetings, stories, and Markdown items open without errors.
- Not tested on real data: sending a comment, because it can notify people.

### Cloudflare check before the release (2026-12-26)

- `cf:build` from a clean copy of `development`, served with `wrangler dev`: pages 200, old routes 307 with the query kept, `/api/dev/sign-in` 404, proxy without a token 401, CSP present, no token or dev flag in the bundle.

### Slice 5 (2026-12-26)

- `npm run test:e2e`: 61/61, 4 of them new (`e2e/row-actions.spec.ts`), with real touch input: swipes, short, vertical, and edge drags, the menu by keyboard and by tap.
- axe with the menu open and mid-swipe, light and dark: 0 violations.

### Slice 6 (2026-12-26)

- `npm run verify` (127 unit tests); `npm run test:e2e`: 65/65, 4 of them new (`e2e/timesheet.spec.ts`): batch save and undo, partial failure and retry without logging twice, impossible hours, target from Settings.
- axe on 6 views, light and dark: 0 violations.
- Real data, read-only: shows 0 of 8 h on a day whose only logs were undone, and lists all 9 open tasks. A real day with hours still needs a look.

### Slice 7 (2026-12-26)

- `npm run verify` (139 unit tests); `npm run test:e2e`: 69/69, including 3 for Inbox and 2 new ones for Search.
- axe on 8 views, light and dark: 0 violations.
- Real data, read-only: 5 mentions, each with the comment that names me, 2 marked as answered, 0 falsely new; the empty Following tab; "test api" finds 22 open items; an ID comes first. My Work now makes 22 requests on opening (mentions included).

### Slice 8 (2026-12-26)

- `npm run verify` (140 unit tests); `npm run test:e2e`: 70/70.
- axe on 10 views, light and dark: 0 violations. Lighthouse mobile, Accessibility/Best Practices: help 100/100, settings 100/100, offline 100/100.
- Real data, read-only: Sprint, four saved queries, and the connection test work. Sprint's Burndown card used to be empty for a token without Analytics access when ADO had no picture either; it now draws its own chart.

### Second release (2026-12-26)

- `npm run verify` (140 unit tests) and `npm run test:e2e` (70/70) on the released code.
- `cf:build` from a clean copy, served with `wrangler dev`: pages 200, redirects keep the query, dev sign-in 404, proxies 401 without a token, the address cap answers 429 after 1,200 requests.
- Live site, signed out: same results, no page errors or overflow at 360px in light and dark, and the new Sprint code is served.
- Still untested: a real comment, a real batch save, swipes on a physical phone, updating an installed PWA.
