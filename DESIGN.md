# DESIGN.md

The design north star for ADO Work Companion. Every UI change follows this file, even when neighbouring legacy screens do not yet. Update it in the same PR when a token or pattern changes.

## Direction: "Focus and stories"

Chosen 2026-12-26 from five mock directions ([mockups](https://claude.ai/artifact/MCxD5e3QDyCpR93o5DVWRf), direction D with E's typeface). It replaces "Boards+ structure, Ledger dark", which felt flat and, in dark mode, had surfaces too close to tell apart.

The app serves one person's day. The task you are on comes first and large, with its actions one tap away. Every task shows its User Story, because the story is where people talk.

### Principles

1. **Me first.** My Work is home, and everything tied to `@me` leads. Other people's work is one tab away in Search, never mixed in.
2. **Simple first, advanced on request.** A screen opens with what most people need. Filters, tree, links, and estimates sit one level down and are never removed.
3. **One blue acts.** Blue marks the current task and the main action. Ink (`--story`) belongs to the User Story. Because each owns a colour, people can see where a comment will go before they send it.
4. **State is never colour alone.** A dot or tint always comes with the state's name.
5. **Numbers are data.** Hours and counts are large, bold, and aligned (`tabular-nums`).
6. **Phone first, always.** Design at 360px (see AGENTS.md › Mobile-first), with actions in reach of the thumb.
7. **Dark is its own design.** True black ground, neutral raised surfaces, a lighter blue for text. Never an inverted light theme, never blue-tinted greys.
8. **Motion explains state changes only.** Nothing loops. The global reduced-motion rule applies.

## Tokens (`src/app/globals.css`)

Stored as oklch; hex here for reference. Use tokens, never raw values.

| Token                | Use                                           | Light     | Dark      |
| -------------------- | --------------------------------------------- | --------- | --------- |
| `--background`       | Ground                                        | `#F1F2F5` | `#000000` |
| `--card`             | Cards, lists, inputs, bottom sheets           | `#FFFFFF` | `#17191F` |
| `--popover`          | Menus above cards                             | `#FFFFFF` | `#1F222A` |
| `--foreground`       | Text                                          | `#101223` | `#F4F5FA` |
| `--muted-foreground` | Secondary text                                | `#5A5F70` | `#A7ACBD` |
| `--primary`          | Blue **fills**: main action, current task     | `#1F3DFF` | `#3650FF` |
| `--primary-soft`     | A control on a blue fill                      | `#4159FF` | `#4A62FF` |
| `--action`           | Blue **text and icons** on ground or cards    | `#1F3DFF` | `#93A3FF` |
| `--accent`           | Blue tint behind icons, hover                 | `#E4E8FF` | `#262B45` |
| `--story`            | User Story band, story comments, active pivot | `#101223` | `#E6E8F2` |
| `--sidebar`          | Phone tab bar and desktop sidebar             | `#101223` | `#1D2028` |

`--primary` is too dark for text on black, so blue text always uses `text-action`, never `text-primary`.

Work item types (`--wit-*`) and state categories (`--state-*`) keep their hues. State dots use the project's own process colours from `workitemtypes` when ADO provides them (near-white ones fall back to the category token).

**Type**: Atkinson Hyperlegible Next, drawn so 0/O, 1/l/I, and 8/B stay distinct, which matters for work item IDs. Atkinson Hyperlegible Mono is for code only (WIQL, tokens). Page title 26px/800, card title 20px/700, body 14 to 16px, nothing below 12px.

**Shape**: buttons, inputs, and pivots are pills. Radii: `sm` 8, `md` 14, `lg` 18, `xl` 24 (cards and lists), bottom sheets 28. Cards have no border or shadow; the ground separates them. Only floating things cast a shadow.

**Icons** (`src/components/icons.tsx`): solid shapes with details cut out in `--icon-cut`, used for the daily screens and work item types. Lucide outlines are for utility actions (refresh, close, chevrons).

## Patterns

### My Work (`src/features/my-work`)

- **Three sections** (`buildMyWork`): a card for each started item, from any sprint; **Up next**, not started and in a running sprint; **Other sprints**, everything else, collapsed. Other sprints opens by itself when nothing is up next, so the screen never looks empty while someone has work.
- **Focus card**: the User Story band in `--story` (tap to comment on the story), then a blue body with the state, hours left, title (3 lines), Log time, and Comment. With several cards, a slice of the next one shows there is more to swipe. From `md` they form a grid.
- **Story group**: the story as a heading with its comment count, my tasks as 56px rows below it. A story of mine that holds my tasks is a heading only. Items without a story go last.
- **No estimate is not zero**: say "No estimate" on a card and leave the hours out of a row.
- **Action sheets** (`ActionSheet`): one job on one item. From the bottom on phones, the side from `md`. The item's title is always shown.
  - **Move to** lists the type's states. It never guesses the next one, because workflows differ.
  - **Log time**: half-hour steps or typing, with the effect shown before saving. Over-runs are explained, not blocked.
- **Undo** is on every quick save (`useWorkItemUpdate`).

### Work item tree-table (`src/features/work-items/work-item-tree.tsx`)

- ARIA tree: `ul[role=tree]` > `li[role=treeitem]` with `aria-level`, `aria-setsize`, `aria-posinset`, `aria-expanded` (parents only), and `aria-selected` (the open item). Roving tabindex: one row is tabbable. ↑/↓ move, → expands or enters, ← collapses or goes to the parent, Home/End jump, Enter/Space opens.
- **Parent row**: `bg-muted/50` band, semibold title, rotating chevron (the whole 44px gutter is the hit area), a rollup bar plus "done/total" in the meta line, and summed remaining hours in Rem. A collapsed parent shows a child-count pill.
- **Child row**: plain background, the assignee in the meta line, its own hours.
- **Context row**: an item that doesn't match the filters itself but groups the items below it (for example a story assigned to someone else, above your task). Its glyph and title are muted, with **no extra label**: ADO users already read parents as grouping. It still rolls up the children loaded under it, so with **Show all children** off a story shows your share: your tasks' progress and hours.
- **Ancestry**: the full parent chain above the matches is loaded (up to 4 levels: Story → Feature → Epic → …) as context rows. Their other children are never loaded. Ancestors the token can't read are skipped, and closed ancestors are hidden in the Open view.
- **Custom types**: standard types use the `--wit-*` tokens. Custom process types (for example "Meetings") use their ADO icon (mapped to a matching Lucide icon) and their ADO colour, with lightness clamped per theme (`.wit-custom-glyph`) so pale or deep process colours stay legible.
- **Rails**: a 1px `--border` line per ancestor level, with an elbow into each child.
- **Selected (open) row**: `bg-primary/10` plus a 3px inset primary bar on the leading edge.
- **Columns**: phones have Title (flex, 2-line clamp) and Rem. (right-aligned); the state dot and label lead the meta line. From `md` up: Title (1 line), Assigned to, State, Rem. The column header is decorative (`aria-hidden`).
- **Indent**: `--tree-indent` is 14px on phones and 20px from `md` up, so deep Epic → Task chains keep room for titles.
- **Tree is the default view.** Flat list mode reuses the same rows at level 1, so the two modes look the same.

### Lists: Inbox, Search (`work-items-view.tsx`, `work-item-filters-sheet.tsx`)

- **One engine, two views**: `WorkItemsView view="inbox" | "search"`. Only Search has the search row and filters, and only Search remembers saved filters.
- **One search row**: a `type="search"` field (the keyboard's search key submits it; an in-field clear button) plus a **Filters** button with a count badge. A separate Search button appears only from `md` up.
- **Pivots** (`WorkItemQuickViews`): pill tabs, the active one in `--story`. Inbox has Mentions and Following; Search has Everyone, Assigned to me, and My activity. They're backed by the `@Me`, `@Follows`, `@RecentMentions`, and `@MyRecentActivity` WIQL macros.
- **Active filter chips**: every non-default filter (search, type, status, team, sprint, a specific assignee, "Matching children only") is a removable chip, plus "Clear all" when there are two or more. Chips are 36px tall with a 44px hit area (`::before`).
- **Filters sheet**: a bottom sheet on phones (grab handle, max 88dvh, safe-area padding) and a right sheet from `md` up. Filters apply live. The footer has Reset and Save in one row and a full-width "Show work items".
- **Toolbar**: one row with the count (short on phones), List/Tree (icon-only on phones), a single Expand/Collapse toggle, and Refresh.

### Work item detail sheet (`work-item-detail-sheet.tsx`, `work-item-quick-update.tsx`)

- **Header**: the type and `#id` on a small line, then the work item title (2-line clamp) as the sheet title, and a 44px close button.
- **Quick update card** (first thing in the sheet). These are the daily actions, one tap each:
  - **State chips**: the type's process states with ADO colours. A tap saves the state immediately, and the toast offers **Undo**. "Removed" is never a chip.
  - **Log work composer**: the +0.5h / +1h / +2h / +4h chips and the −/+ stepper only **build an amount** (or type one, e.g. 2.5). A live preview shows both effects ("Remaining 4 → 1.5h · Completed 0 → 2.5h"), and one **Log 2.5h** button saves it in a single PATCH (`buildLogWorkPatches`; Remaining never goes below 0).
  - **Validation**: block only impossible input (not a number, ≤ 0, more than 40h in one log). Show the reason under the field and disable Log. Hours round to 2 decimals.
  - **Over-runs are allowed, and explained**: estimates are guesses. The preview notes "1h more than the remaining estimate." and "Completed goes 1h past the original 8h estimate." in muted text with an info icon, not as errors.
  - **Remaining after**: when a log would clear Remaining, a field asks how much is still left (default 0), saved in the same PATCH (`planLogWork`).
  - **Close nudge**: when Remaining reaches 0 on open work, the success toast offers "Mark as <process done state>" (Undo follows from the state change).
  - **Adjust remaining only**: a disclosure for re-estimates ("Set remaining to …h"), labelled so it's clear Completed doesn't change. Save is enabled only for a valid, changed number.
- **Full form** below, unchanged. **Footer**: one row on phones (delete icon, Close, Save changes) with safe-area padding.
- **Toasts over modals**: `[data-sonner-toaster]` keeps pointer events, and Sheet/Dialog ignore outside-interactions on toasts, so toast actions work while a sheet is open.

### App shell (`src/components/layout`)

- **Navigation model** (`src/core/constants/navigation.ts`): four tabs (My Work, Inbox, Search, Sprint) and a menu (Queries, Settings, Help). Old routes redirect and keep their query string.
- **Phone tab bar**: a floating `--sidebar` pill, 64px tall and 12px from the edges, with the active tab filled blue. Anything fixed above it uses `.above-tab-bar`.
- **Phone header**: the page title is the phone `<h1>` (page headers are `hidden` below `md`, so each breakpoint has exactly one visible `<h1>`). The profile button shows initials, opens the menu sheet, and gets a red dot when the connection fails.
- **Sidebar (md+)**: same colours as the tab bar; tabs first, then the menu items.
- **Motion tokens** (`@theme`): `--ease-standard`, `--ease-emphasized`, `--duration-quick` (150ms), `--duration-moderate` (220ms). Use them as `duration-(--duration-moderate) ease-(--ease-standard)`.

### Sprint (`src/features/dashboard`)

How the sprint is going, built with the `dataviz` method (form first, colour last, validated):

- **Scope row** above everything it filters: one "Team · Member" button opening a sheet, plus Refresh. Below it, the sprint name and dates.
- **Summary**: a **hero figure** (remaining hours, 48px sans, proportional digits), a **days-left meter** ("Day 11 of 14", counting both ends; the track is a lighter step of the fill's hue), and four stat tiles (Done %, Completed h, Open items, Closed items).
- **One counted set**: every number (hero, tiles, burndown end, state bar, open-work list) is computed over **leaf** sprint work (no child links, not Removed), with "done" from the process state categories (`summarizeSprintWork`, `isCountedSprintWork`). Never mix sources on one screen.
- **Open work**: leaf items not done, in progress first, as tree rows (max 20, then a link to Work Items). A tap opens the work item sheet with Quick update. On phones it sits right after the summary; from `lg` it's the left column.
- **Burndown**: emphasis form. Remaining is the accent 2px line with a 10% wash, the end dot (r4, 2px surface ring) and the one direct label; ideal is a grey 2px context line. Two series, so there's a line-key legend. Hairline solid gridlines on round ticks. A crosshair tooltip works with pointer and ←/→/Home/End, and **Show data** opens a table, so no value is hover-only. Rendered at measured pixel width (`useElementWidth`), not a scaled viewBox.
- **By state**: part-to-whole as one stacked bar (12px, 2px surface gaps, 4px outer radius) with a counted legend. States are ordered by progress, so they use an **ordinal blue ramp** (`--progress-*`, validated with `validate_palette.js --ordinal` in light and dark). Categorical state colours failed the CVD check (Resolved vs Done under protan, ΔE 2.3).
- **Responsive by container**: tree columns use container queries (`@container` with `@2xl:`), so a half-width column keeps the phone row layout.

### States (`src/components/shared/states.tsx`)

- **EmptyState**: an icon in a muted circle, a title that says what's missing, one line on why, and **one** action that helps (for example "Clear filters" or "New work item"). Dashed border.
- **ErrorState**: a destructive alert with the message, ADO's suggestions when it returns any, and **Retry** (44px, shows progress).
- **RowsSkeleton**: placeholder rows shaped like tree rows, so a list doesn't jump when it loads. Use it for every list load; refetches keep the old render dimmed instead.

### Queries, Settings, Help

- **Queries**: phones show the library _or_ the open query; `lg` shows both. The library is a searchable folder tree of 44px rows; each row is one button, with an icon for the query type (flat, tree, direct links). Search results show each query's path. **Opening a query runs it**; results are tree rows, WIQL sits behind "Show WIQL", and Refresh re-runs.
- **Settings**: grouped sections (a small uppercase heading above one card). Theme is a one-row segmented radio group. In the connection form: the token field's show, copy, and clear actions sit inside the field (copy and clear only appear once there's a token), Test Connection and Save share one row, and Reset is a quiet destructive button below them. Its footer is sticky only in first-run setup, where there's no bottom nav.
- **Help**: a smaller logo on phones; sticky, horizontally scrolling pill tabs with an edge fade; headings use `scroll-mt-20` so the tabs never cover them.

## Redesign Roadmap

One PR per slice. Tick each when it merges to `main`. The first redesign (Boards+ / Ledger, six slices) shipped 2026-10-23.

- [ ] 1. Groundwork: safe saves (#43) and local sign-in (#44)
- [ ] 2. New look and shell: tokens, typeface, tab bar, menu, routes
- [ ] 3. My Work: current-task cards, Up next grouped by User Story
- [ ] 4. Task screen: story band, log time, comments on the task or its story
- [ ] 5. Row quick actions
- [ ] 6. Today timesheet
- [ ] 7. Inbox and Search
- [ ] 8. Sprint and remaining screens

Until a slice ships, its screen has the new tokens but its old layout; the patterns above describe that layout.
