# my-work-redesign

Branch: one per slice (now feat/new-shell) · Started: 2026-12-26 · Status: in progress

## Goal

Put one person's day first: see my tasks, update hours and state, and comment on a task or its User Story. Replace a look the user found weak, especially in dark mode.

## Decisions (with why)

- **Tabs: My Work, Inbox, Search, Sprint**; Queries, Settings, and Help behind the profile button (user, 2026-12-26). Dashboard and Work Items both listed my tasks, and mentions were hidden in a tab.
- **Direction D with E's typeface** (user, 2026-12-26), from five mockups: https://claude.ai/artifact/MCxD5e3QDyCpR93o5DVWRf
- **This phase also adds** the Today timesheet and row quick actions. The other ideas stay in `next-features-can-we-add/`.
- **Slice 2 reuses the existing list** for My Work, Inbox, and Search, so every tab is useful before slices 3 and 7 rebuild them. Saved filters apply to Search only, so they can't hide someone's own tasks.
- **`--action` next to `--primary`**: the blue that works as a button on black is too dark as text.
- **Redirects are temporary (307)**, like the hosting ones: browsers cache permanent ones, which makes a rollback hard.

## Open questions

- Next.js has no fallback metrics for Atkinson Hyperlegible Next, so text can shift slightly on the very first load.

## Progress log

- 2026-12-26: Slice 2 built: tokens, typeface, icons, tab bar, menu, sidebar, routes, redirects.

## Verification evidence

### Slice 2 (2026-12-26)

- `npm run verify` (93 unit tests); `npm run test:e2e`: 50/50, 4 of them new in `e2e/navigation.spec.ts`.
- axe (WCAG 2.1 AA) on 12 screens, in light and dark: 0 violations.
- Lighthouse mobile on /help and /settings: Accessibility 1.0, Best Practices 1.0. The signed-in screens were covered by axe only.
- 360px with long titles: no horizontal overflow, with mocked and real data.
- Real data, read-only: My Work, Inbox, Search, Sprint, and Queries load. Sprint got one 403, probably the optional Analytics permission, and still rendered.
