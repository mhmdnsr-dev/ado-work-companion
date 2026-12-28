# DESIGN.md

The design north star for ADO Work Companion. Every UI change follows this file, even when neighbouring legacy screens do not yet. Update it in the same PR when a token or pattern changes.

## Direction: "Focus and stories"

Chosen 2026-12-26 from five mock directions (direction D with E's typeface). It replaces "Boards+ structure, Ledger dark", which felt flat and, in dark mode, had surfaces too close to tell apart.

The app serves one person's day. The task you are on comes first and large, with its actions one tap away. Every task shows its User Story, because the story is where people talk.

### Principles

1. **Me first.** My Work is home, and everything tied to `@me` leads. Other people's work is one tab away in Search, never mixed in.
2. **Simple first, advanced on request.** A screen opens with what most people need. Filters, tree, links, and estimates sit one level down and are never removed.
3. **One blue acts.** Blue marks the current task and the main action. Ink (`--story`) belongs to the User Story. Because each owns a colour, people can see where a comment will go before they send it.
4. **Accents have one job each.** Mint is hours and progress, coral is bugs and what needs you, sun is resolved. If a colour doesn't say one of those, leave it out.
5. **State is never colour alone.** Each has its own shape, and its name is beside it.
6. **Numbers are data.** Hours and counts are large, bold, and aligned (`tabular-nums`).
7. **Phone first, always.** Design at 360px (see AGENTS.md › Mobile-first), with actions in reach of the thumb.
8. **Dark is its own design.** True black ground, neutral raised surfaces, a lighter blue for text. Never an inverted light theme, never blue-tinted greys.
9. **Motion explains state changes only.** Nothing loops. The global reduced-motion rule applies.

## Tokens (`src/app/styles/colors.css` and `theme.css`)

The values live only in the CSS. This file says which one to use and why, so nobody has to guess.

### Which value do I use?

| I need                             | Use                                                                                                                                                                                                                                                 |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A button                           | `<Button>`: 44px, no size class                                                                                                                                                                                                                     |
| The actions on a card or panel     | `<Button size="md">`: 48px                                                                                                                                                                                                                          |
| The one main action                | `<Button size="lg">`: 52px. If its name may need two lines, add `h-auto min-h-control-lg whitespace-normal`                                                                                                                                         |
| A button with only an icon         | `<Button size="icon">` with an `aria-label`                                                                                                                                                                                                         |
| A text field or a select           | `<Input>`, `<SelectTrigger>`: 44px, no size class. `h-control-field` (50px) for search and comments                                                                                                                                                 |
| Something else to tap              | `min-h-control`, or `min-h-control-lg` for a row in a list                                                                                                                                                                                          |
| Space from the screen's edge       | `px-page`: right on phones and on desktop. A panel narrower than the page doesn't use it                                                                                                                                                            |
| Space inside a card                | `p-card` in lists of work, `p-panel` in sheets, dialogs and sections to read or fill in                                                                                                                                                             |
| Gaps inside a component            | Steps of 4px: `gap-2` between an icon and its text, `gap-3` in a row, `space-y-4` between blocks                                                                                                                                                    |
| Text                               | One of the eight styles under **Type**                                                                                                                                                                                                              |
| Text or an icon on strong colour   | `text-on-fill`, or the colour's own `-foreground`                                                                                                                                                                                                   |
| The shade behind a sheet           | `bg-scrim/50`                                                                                                                                                                                                                                       |
| Corners                            | `xl` cards, `folder` a User Story, `lg` a box inside a card, `md` menus and blocks, `sm` icon tiles, `check` tick boxes, `badge` a tiny tile, `xs` and `column` charts                                                                              |
| Corners of what floats             | `sheet` a sheet from the bottom, `panel` other panels there, `bar` floating bars and pill groups, `bar-item` inside them, `field` a pill that may grow, `full` pills                                                                                |
| A shadow                           | None, unless it floats: `raised` menus, `floating` bars and dialogs, `panel` and `dock` at the bottom edge                                                                                                                                          |
| A layer                            | `z-raised`, `z-sticky`, `z-header`, `z-bar`, `z-overlay`, lowest first                                                                                                                                                                              |
| Motion                             | `duration-quick` colours and chevrons, `short` dialogs, `moderate` what moves, `long` and `slow` a sheet closing and opening, `slow` bars that fill; `ease-standard`, `ease-emphasized` for bars, `ease-slide` for sheets, `ease-turn` for the tree |
| A different layout on wide screens | `md:` from tablets (the bar at the top) , `lg:` two columns, `xl:` every board column                                                                                                                                                               |
| The screen's size in code          | `useMediaQuery(from('md'))` from `src/lib/screens.ts`. Prefer classes: they are right on first paint                                                                                                                                                |

**Nothing fits?** Use the nearest name. If that is really wrong, add a name to `theme.css`, `cn` (`src/lib/utils.ts`) and this table in the same PR. Never a one-off, and never a disabled rule. Sizes that come from data (a chart's bar) or from the screen (`calc` with a safe area, `vw`) are fine where they are.

`npm run verify` checks this: ESLint (`eslint/design-rules.mjs`) refuses made-up values and names the right one, and `design-standard.test.ts` finds classes that don't exist, copies that differ from the CSS, and text under 4.5:1.

**The names hold the look as it is.** Changing a value in the CSS changes the design everywhere, so do that only when a change of design is wanted.

### Colours

| Token                | Use                                           |
| -------------------- | --------------------------------------------- |
| `--background`       | Ground                                        |
| `--card`             | Cards, lists, inputs, bottom sheets           |
| `--popover`          | Menus above cards                             |
| `--foreground`       | Text                                          |
| `--muted-foreground` | Secondary text                                |
| `--primary`          | Blue **fills**: main action, current task     |
| `--action`           | Blue **text and icons** on ground or cards    |
| `--accent`           | Blue tint behind icons, hover                 |
| `--story`            | User Story band, story comments, active pivot |
| `--hours`            | Mint fill: hours done, progress               |
| `--hours-text`       | Mint text on ground, cards, `--hours-soft`    |
| `--track`            | The empty part of a bar or ring               |
| `--alert`            | Coral fill: new counts and dots, dark text    |
| `--alert-text`       | Coral text and bug icons                      |
| `--alert-soft`       | Behind coral text and bug icons               |
| `--state-resolved`   | Sun: resolved, waiting for review             |
| `--sidebar`          | Phone tab bar and other floating bars         |

`--primary` is too dark for text on black, so blue text always uses `text-action`, never `text-primary`.

Coral means "needs you"; `--destructive` (red) stays for errors and deleting. Measured contrast: text pairs at least 4.5:1, bars and rings at least 3:1 against the card. The sun dot is lower on white, so it always sits beside the state's name.

**States** use one set of shapes everywhere (`StateDot`): an empty grey ring for not started, half blue in progress, a sun ring with a tick for resolved, a mint tick for done. Custom states take the colour of their category, not their ADO colour. When the name says more ("On Hold", "Ready for UAT", "Testing"), `stateKind` gives them their own sign on a disc in that colour, because one team can have ten states in progress. So the colour says how far, and the sign says what. Pass `state` to `StateDot` wherever one item's state is shown; leave it out for a whole column. Finished states always show the tick. Lists show it as a `StateLabel`: the shape, then the name. Only a state that is a button has a pale tint (`--state-*-soft`). **Types**: tasks blue, bugs coral, stories teal; epics and features keep a hue of their own. Rows show the type's small icon (`TypeGlyph`) and its name beside the state.

**Stories and people** share eight colours, the "Sea" set beside the brand blue (`--tone-1` to `8`: violet, teal, plum, sky, green, navy, lilac, slate), set with `data-tone`: `tone-soft` is the pale ground, `tone-text` a name on it or on a card, `tone-mark` the bookmark, and `tone-deep` goes behind white text. The bookmark has its own shade because sky is too light behind text. A story gets the colour its neighbours don't have and keeps it on this device (`useStoryColors`); the order means nothing. Each colour has its own symbol in the bookmark (`StoryMark`), and the name is always there, so colour is never the only sign. People are round initials (`PersonAvatar`), coloured by name. These colours never mean a state.

**Type**: Atkinson Hyperlegible Next, drawn so 0/O, 1/l/I, and 8/B stay distinct, which matters for work item IDs. Atkinson Hyperlegible Mono is for code only (WIQL, tokens). Eight styles and three weights (400, 600, 800), set in `theme.css`. Each sets size, line height and weight together; ESLint rejects any other size.

| Style          | For                              |
| -------------- | -------------------------------- |
| `text-display` | The one big number               |
| `text-title`   | Page title                       |
| `text-heading` | Section, current task, sheet     |
| `text-item`    | Task and story titles in lists   |
| `text-body`    | Descriptions, comments, inputs   |
| `text-label`   | Buttons, tabs, state             |
| `text-meta`    | Secondary text                   |
| `text-micro`   | Tab bar, badges. Nothing smaller |

**Shape**: buttons, inputs, and pivots are pills. Cards have no border or shadow; the ground separates them. Only floating things cast a shadow.

**Cursor**: everything clickable shows the hand, from one rule in `globals.css`. Don't set `cursor-default` on something that can be clicked.

**Icons** (`src/components/icons.tsx`): solid, rounded shapes with one detail, for the daily screens and work item types. Lucide outlines are for utility actions (refresh, close, chevrons). On a card or the ground an icon may take the colour of its job, the same one everywhere:

| Class         | For                                    |
| ------------- | -------------------------------------- |
| `icon-work`   | My Work, tasks, search                 |
| `icon-talk`   | Comments, queries, text                |
| `icon-time`   | Logging time, the timer                |
| `icon-sprint` | The sprint, board, dates, User Stories |
| `icon-watch`  | Follow, pin                            |
| `icon-inbox`  | Inbox                                  |

On a strong colour leave the class out: the icon takes the text colour and its detail is cut out in `--icon-cut`. A task is a hammer: work to do. It's never a box, because that looks like something to tick.

## Patterns

### My Work (`src/features/my-work`)

- **One folder per User Story** (`StoryFolder`): a pale panel in the story's colour that frames its tasks, with its bookmark, the name in that colour, "3 tasks, 6.5 h left", the story's comments, and a + to add tasks. Stories I'm working on come first; items without a story go last, without a panel.
- **Every task has the same card** (`TaskCard`), New and Resolved ones too: the type's icon and the name on top, then one row with the state (opens **Move to**), the hours ring, Comment and ⋯. Cards of one story are a small gap apart, so the story's colour separates them. The task whose timer runs, else the latest in progress in a running sprint (`MyWork.current`), leads its folder, and its folder leads the page. After it: started, not started, resolved.
- **The hours ring** (`HoursRing`) is Log time: the number is the hours left, the ring the hours done. Without hours left to show it keeps the clock. While the timer runs, Stop takes its place, and the time stands under the name, so the row of buttons never changes size.
- **What counts as now**: started work from any sprint, plus what isn't started in a running sprint, or left from the sprint that just ended (within 14 days, marked "From Sprint 3"). **Other sprints** holds everything else, collapsed into one line; it opens by itself when nothing is left to start. An empty section says why; it never just disappears.
- **Selecting** turns every task into a row to tick, the current one included.
- **Saving is always visible.** A button that waits for Azure DevOps shows a spinner in place of its icon and can't be tapped twice. When the button is gone, as in a menu or a message's Undo, `toastWhile` shows a message until it's done, and another says how it ended. Reactions are the exception: they show at once and go back if saving fails.
- **What changed** (`useChangedItems`, rules in `seen-items.ts`): one blue line on my task when someone else changed it since I last opened it, saying who and what, state first. Opening the task clears it and shows the list once at the top, under "Since you last looked". A line above My Work counts them and clears all, with Undo. My own changes, links and board order never count. Plain text, not a pill, because pills are states; no number on the tab, because the Inbox has the one for things waiting for an answer.
- **Nudge** (`Nudge`, rules in `workItemNudge`): one coral line on a started task when it's tagged Blocked, has no hours left, or hasn't changed for 4 days, in that order. Tapping it opens the matching sheet, so nothing changes by itself. Dismissing hides it on this device until the item changes. On the board, only my own cards get one.
- A story of mine that holds my tasks is a folder only, not one more task.
- **Row actions** (`TaskCard`): every card has a ⋯ menu with Log time, Start timer (Continue or Stop), Move to, Comment, and Follow. Some repeat a button on purpose, because swipes can't be seen. On touch screens, dragging right opens Move to and dragging left opens Log time (Comment, for items without hours). A swipe only opens a sheet, so a stray one changes nothing. It arms at 72px, turning blue, and ignores the screen edges, where phones use swipes to go back.
- **Menus that open sheets are not modal** (`modal={false}`), so they never hide the page from screen readers.
- **All tasks started is not empty**: with tasks above, My Work shows only "Add tasks from a template". An empty message appears only when this sprint has no open task of mine.
- **No estimate is not zero**: keep the clock in place of the hours ring, and leave the hours out of a row.
- **Action sheets** (`ActionSheet`): one job on one item. From the bottom on phones, the side from `md`. The item's title is always shown.
  - **Move to** lists the type's states. It never guesses the next one, because workflows differ.
  - **First screen**: the page's name and the tabs are in the HTML (`StartFrame`), and someone new sees the first setup step (`SetupPlaceholder`). Never a screen of only grey boxes. `returning:` styles tell the two apart before the page is drawn.
  - **Home page** (`features/home`): what someone new sees at `/`. One blue area with the promise, one action and the real app; then one job per section with its own screen. No cards, no decoration, pictures only from `docs:screenshots`.
  - **Log time**: a slider or typing, with the effect shown before saving. Over-runs are explained, not blocked. When a log uses up the hours, **Hours left after logging** can say how much is still to do; empty means 0, and the line beside the hours shows the result.
- **Timer** (`src/features/timer`, `task-timer.ts`): start it in a task's ⋯ menu or in Log time; Stop fills in the hours, to the nearest quarter, and nothing is saved without a tap on Log.
  - One runs at a time. Starting another stops it, and it keeps its time until that is logged or discarded. A break is Stop, then Continue, so there is no Pause.
  - While it runs, Stop takes the place of Log time on the card, and of the hours in the form, so time is never counted twice. `TimerLine` shows it on every page, with any time not logged yet.
  - It never moves the task's state, because workflows differ. Under a minute isn't kept. Over 10 hours was probably forgotten, so the hours stay empty and it asks.
  - The device keeps the start time and the task's number, never its text. Undo after logging brings the time back.
- **Follow** (`useFollow`, `FollowButton`) is Azure DevOps' own follow, so the website shows it too and emails come with it; the toast says so. It's a labelled button on every task screen and an entry in the row menu. **Pin** is different: it keeps an item on this phone and tells nobody.
- **Undo** is on every quick save (`useWorkItemUpdate`).

### Today timesheet (`src/features/timesheet`)

- **Large text gets the room, not the space around it.** `--spacing` grows with the text size but stops at 4.5px a step on a 360px screen, so paddings and icons don't push words off it. Nothing may be cut off or scroll sideways at 200% text (`e2e/large-text.spec.ts`):
  - Use spacing steps (`top-15`, `--spacing(15)`), not `rem`, for anything that lines up with a bar.
  - A single-column `grid` needs `grid-cols-1`: without it, the longest word sets the width.
  - Rows and pill groups may wrap (`flex-wrap`). A button with a long name takes `h-auto min-h-11 whitespace-normal`.
  - Only names under icons (`bar-text`), board columns (`column-text`), the app bar and the number in the hours ring (`app-bar-text`) stop growing, because whole and smaller beats cut off.
- **The phone app bar fits 125% text at 360px**: its title, ring and menu button stop growing there, so the title isn't cut.
- **Hours ring** in the My Work header: "5.5 of 8 h", always in view, opens the sheet. Pages add their own control to the phone app bar with `AppBarActions`.
- **Today sheet**: the total and what's to go, a bar with one block per task (what you're adding shows lighter), the tasks logged today, then every open task with its own stepper. One button saves them all and says how much on how many tasks. Tasks from other sprints sit behind "Show N from other sprints".
- **Partial failures**: what saved is cleared, what failed keeps its hours and shows ADO's reason, and Undo covers only what saved.
- **Where the number comes from** (`hoursLoggedSince`): my changes to Completed Work since midnight on this device, read from item history. Nothing extra is stored, hours logged on the ADO site count too, and an undone log counts as nothing.
- **Daily target** (`useHoursPerDay`), one number for the ring, the sheet and Sprint: my own from Settings (saved on the device), else my capacity in the running sprint, else in the latest sprint that has it, else 8h. Say where it comes from wherever there's room.
- **My working days** (`work-days.ts`, `useWorkDayChoices`), in Settings under the daily target: the team's week from Azure DevOps, until changed. Changes stay on the device and never touch ADO. It says where it comes from and has its way back ("Use my team's days"). They set my time left in Sprint > Progress. **Days off belong to a sprint, so they aren't a setting.** **Days off this sprint** in Sprint > Progress (`SprintDaysOff`, `sprint-days.ts`) shows only the current sprint's days as a small calendar: tap a working day to be off, tap again to undo, and the hours left change below it. Days off from ADO's Capacity tab, mine or the team's, are outlined and can't be changed here. My own stay on the device. Settings links to it (`?open=days-off`). After the sprint has ended it says so instead of showing the calendar. Don't use the browser's date field: it ignores this design.

### Standup (`src/features/standup`)

- Opens from the Today sheet, and from the My Work header on desktop. Plain text in an editable box, with Copy, and Share where the device has it.
- **Last active day**, not "yesterday": the last day before today with hours, a move, a comment or a new item of mine. That skips weekends and holidays without a setting. It looks back 7 days.
- **Today** is what's in progress, or the first three up next when nothing is. Resolved work waits for someone else, so it's left out. **Blocked** goes by the tag.
- **What's on today?** Closed at first, with the number chosen, so the text stays in view. Its ticks add or remove a line under Today: tasks in progress start ticked, tasks not started are there to add. The text decides what is ticked, so edits by hand are never lost. Nothing changes in Azure DevOps.
- The text is made once per opening, so a background refresh never undoes an edit. Nothing is sent or stored.

### My week (`src/features/weekly-summary`)

- Opens beside Standup: from the Today sheet, and from the My Work header on desktop. This week or last.
- **In order**: total hours, a mint column per day, a bar per User Story in its colour, then the report as text to edit, copy or share (`ShareableText`, also used by Standup). Every number is written out, so the bars only compare.
- **The week starts after the longest break** in my working days (`startOfWeek`): Monday for Monday to Friday, Sunday for Sunday to Thursday. Other days show only when they have hours.
- **Finished** means I moved it to a resolved or completed state that week, whatever happened since. Resolved names its state, because it still waits for someone. Hours left, Next and Blocked are about now, so last week leaves them out.
- **History is one request per item**, so six are read at a time with "Reading 12 of 40 items…". At most 200 items; past that it says some hours may be missing.
- Edits are kept per week while the sheet is open. Nothing is sent or stored.

### Without a connection (`src/features/offline`)

- **One quiet line**, "Offline. Last updated 10:42", at the top of the page and in the task. The time is that of the oldest list or task on screen. No banner colour: nothing is wrong with the person's work.
- **Never pretend.** Data that isn't there says "You're offline", not a spinner without end and not "Nothing assigned to you". A lost connection never leads to setup.
- **Keeping work on the device is off by default** and lives in Settings › Offline. My Work offers it once, and only after a connection was lost.
- **Hours, states and comments can wait.** With the setting on, they say "Waiting to be sent" on the row and in the task, can be cancelled, and go out in order when the connection returns and the app is open. The numbers on screen stay as last loaded; the waiting change is listed beside them.
- **Ask only when it matters**, and show both values: someone moved the state, the hours left changed under a typed "still left", or a comment may be there already. The choices look equal, because only the person knows which is right.
- Everything else (new items, details, files, changing several) still needs a connection. It says so, and typed text stays.

### Work item tree-table (`src/features/work-items/work-item-tree.tsx`)

- ARIA tree: `ul[role=tree]` > `li[role=treeitem]` with `aria-level`, `aria-setsize`, `aria-posinset`, `aria-expanded` (parents only), and `aria-selected` (the open item). Roving tabindex: one row is tabbable. ↑/↓ move, → expands or enters, ← collapses or goes to the parent, Home/End jump, Enter/Space opens.
- **Parent row**: `bg-muted/50` band, semibold title, rotating chevron (the whole 44px gutter is the hit area), a rollup bar plus "done/total" in the meta line, and summed remaining hours in Rem. A collapsed parent shows a child-count pill.
- **Child row**: plain background, the assignee in the meta line, its own hours.
- **Context row**: an item that doesn't match the filters itself but groups the items below it (for example a story assigned to someone else, above your task). Its glyph and title are muted, with **no extra label**: ADO users already read parents as grouping. It still rolls up the children loaded under it, so with **Show all children** off a story shows your share: your tasks' progress and hours.
- **Ancestry**: the full parent chain above the matches is loaded (up to 4 levels: Story → Feature → Epic → …) as context rows. Their other children are never loaded. Ancestors the token can't read are skipped, and closed ancestors are hidden in the Open view.
- **Custom types**: standard types use the `--wit-*` tokens. Custom process types (for example "Meetings") use their ADO icon (mapped to a matching Lucide icon) and their ADO colour, with lightness clamped per theme (`.wit-custom-glyph`) so pale or deep process colours stay legible. Every screen passes `typeLookup` to `TypeGlyph` and `TypeChip`; the types require it.
- **Rails**: a 1px `--border` line per ancestor level, with an elbow into each child.
- **Selected (open) row**: `bg-primary/10` plus a 3px inset primary bar on the leading edge.
- **Columns**: phones have Title (flex, 2-line clamp) and Rem. (right-aligned); the state dot and label lead the meta line. From `md` up: Title (1 line), Assigned to, State, Rem. The column header is decorative (`aria-hidden`).
- **Indent**: `--tree-indent` is 14px on phones and 20px from `md` up, so deep Epic → Task chains keep room for titles.
- **Tree is the default view.** Flat list mode reuses the same rows at level 1, so the two modes look the same.

### Inbox (`src/features/inbox`)

- **Messages first**, newest on top, not grouped by story. In Mentions, **Waiting for your reply** (`waitsForReply`) comes before **Earlier**. A row is the person, what they said, then the item with its type's icon.
- **The User Story is a small link** under the message, in its own colour, only when there is one. It opens the story at its comments. Its place is kept while stories load, so rows never move.
- **Mentions** shows, for each item, the newest comment that names me, even if others wrote after it: that's the one waiting for an answer. **Following** shows the latest comment or change.
- **You replied** marks an item I already answered.
- **New** is a coral dot, a count on the Inbox tab, and "New" for screen readers. ADO keeps no read state, so it's remembered per device. Opening an item marks it read. My own changes, and items I answered, are never new. On first use only the last 3 days count.
- Tapping an entry opens the task screen at its comment box. **Reply** (`ReplySheet`) answers without leaving the list: the comment, then a box that already names its author. Following's replies don't name anyone. It shares its draft and its box (`useCommentDraft`, `CommentBox`) with the task screen, so text started in one is in the other. Nothing to answer, no button.

### Search (`src/features/search`)

- **One field** holds the text, its clear button and the filters button with its count.
- **Quick filters** (`QuickFilters`): My items, Bugs, This sprint, one tap each. They set the same filters as the sheet, so one that's on isn't repeated under Active filters. **This sprint** (`CURRENT_SPRINT`) is saved as itself, not as a sprint's path, so it still holds next sprint. With several teams it covers every sprint running today.
- **Empty box**: **Pinned** (only once something is), then **Opened in this app** (the last 5), then **Recent activity** (what ADO says I viewed or changed). An item shows in the first list it fits. Typing or filtering searches the whole project instead.
- **Pins** are set in an item's menu, up to 20. Pins and opened items are kept as IDs on the device, per organization and project (`src/core/domain/saved-items.ts`); titles load fresh. A pin whose item is gone says so and offers to unpin it.
- **Searches while typing**, after a 400ms pause. Every word must be in the title, in any order; "quoted text" matches exactly. An ID (`4120` or `#4120`) finds its item first, whatever the filters say.
- **Results**: standard rows (`WorkItemRow`) by default, or the tree. Rows stay in the order found, so each task names its User Story with its coloured icon (`useStories`, which loads after the list and never holds it up). On phones, list, tree, collapse and refresh share one "List options" menu; from `md` they are buttons. "Show more" instead of pages. Old results stay, dimmed, while new ones load.
- **No results** offers the likely fix: clear the filters, or include done items.
- **Active filters** are removable chips. **Filters sheet**: a bottom sheet on phones and a right sheet from `md` up. Filters apply live. The footer has Reset and Save in one row and a full-width "Show work items". Saved filters are remembered per project.

### Task screen (`src/features/work-items/task-screen.tsx`)

Full screen on phones, a side sheet from `md`. One item, in the order people need it:

1. **Header**, neutral like every page: back, the type's icon with the type, ID and owner, Follow (the bell takes its colour once I follow), and a menu (pin, open in Azure DevOps, copy link, delete).
   **Its first button follows the browser's history** (`useOpenItem`): a cross on the item opened first, and an arrow on one opened from another item, back to that one. The depth is kept in the history entry itself, so the phone's own Back, forward and a reload agree. A click outside, Escape and **Close all items** in the menu close everything at once. Leaving unsaved details asks first, also when opening another item.
2. **The task in its User Story** (`InStory`, `TaskSummary`): the same `StoryFolder` as on My Work and the board. A tap on the story opens it, and its + adds a task. The card inside holds the full title, the state (opens **Move to**), the hours left of the estimate, and the mint bar of hours done. **Log is the card's only blue fill.** A story itself is framed in its own colour; an item without a story is a plain card.
3. **Log time** (`LogTimeForm`), the same here and in its sheet: the number in a box with a pencil, so it reads as a field, what it leaves, and one button, over a slider of half hours up to 8. At 8 it says to type longer ones. Taller ticks are whole hours. A scroll that starts on it puts the hours back. It grows only for a mistake, to ask about work left, or for one pale sun card (`--warning-soft`) with a warning sign: no hours left, only some left, or the item is closed (`plan.over`). **Empty remaining hours mean none left** once hours are logged (`remainingHours`), because Azure DevOps empties them when an item is closed and leaves them empty when it's opened again. Going over is always allowed, and the message after saving says by how much.
4. **Long texts**: Description, Repro steps, Acceptance criteria. Each shows three lines with Show more, so comments stay in view, and is skipped when empty.
5. **Child items**, when there are any.
6. **Comments** (with a coral "Waiting for your reply" until I answer the newest comment that names me) for the current target, oldest first, mine on the right. The latest 4, with a button for earlier ones. **Reactions** sit under the bubble as counts: tap one to add mine or take it back. The smiley in the bubble opens all six and says who reacted. They show at once and go back if saving fails. **My own comments** have a ⋯ with Edit (`EditComment`, the same box in a sheet, so a comment being written stays) and Delete, which asks. One our box can't hold in full, such as a table, says Edit in Azure DevOps instead. A changed comment says "edited" after its time.
7. **Disclosures**: Details (the full form), Attachments, Linked items, History. Closed at first; their data loads on opening.

- **The dock** is always at the bottom. Normally it's the comment box; with unsaved details it becomes Discard / Save changes. Never both.
- **Comment target**: a switch between this item and its User Story. It and the quick replies show only while writing, or while the target is the story, so the thread gets the room until then. They close on a tap outside, never on blur: iPhones blur the box before a tapped button gets its click. The active tab, the box's border, the send button, and my bubbles all take the target's colour (blue, or the story's; the box's border stays ink). My bubbles are pale, so a long thread stays calm. Each target keeps its own draft, even after closing the screen.
- **Quick replies** (`QuickReplies`, `useQuickReplies`): the people in the thread, then my own phrases, in one row that goes when I write. After a name alone the phrases stay, so naming someone and answering takes two taps. The list lives in Settings, on the device, up to 20; the pencil at the end of the row goes there. The ⋯ on a comment I sent can save it as a quick reply, without the names in it: a phrase is for anyone. The Inbox's reply sheet shows the same phrases.
- **Edits survive**: the form holds only changed fields (`useWorkItemForm`), so a quick update can reload the item without losing typed text. Closing with unsaved details asks first.
- **Rich text** (`RichText`): rebuilt from an allowlist, never inserted as HTML. Pasted ADO images load through the proxy. Markdown goes through `markdownToHtml`, then the same allowlist. A formatted description is edited in Azure DevOps, because the app would flatten it.
- **History says what changed** ("Logged 1.5 h", "Moved to Done"), not revision numbers.
- **Undo or confirm, not both**: quick saves, comments and their edits offer Undo. Only delete, removing an attachment, and discarding edits ask first (`ConfirmDialog`).
- **Sheets and dialogs** share one header: title and one line on the left, a round 44px close button on the right. Closing puts the focus back on what opened them, or on the page; `ui/sheet` and `ui/dialog` do it, so features don't.
- **Toasts over modals**: `[data-sonner-toaster]` keeps pointer events, and Sheet/Dialog ignore outside-interactions on toasts, so toast actions work while a sheet is open.

### App shell (`src/components/layout`)

- **Navigation model** (`src/core/constants/navigation.ts`): four tabs (My Work, Inbox, Search, Sprint) and a menu (Queries, Settings, Help). Old routes redirect and keep their query string.
- **Phone tab bar**: a floating `--sidebar` pill, 64px tall and 12px from the edges, with the active tab filled blue. **New** sits in the middle, white, so it's in reach on every screen and never covers a row. Nothing else floats above the bar.
- **Changing several items** (`useSelection`, `SelectButton`, `SelectionBar`): a visible Select button on a list's heading, in My Work and in Search results (not the tree). Tick boxes take the type icon's place, so titles don't move, and the bar takes the tab bar's place. Pick a value, check what changes from what, save. What fails stays ticked with its reason; one Undo covers what was saved.
- **Task templates** (`TemplateSheet`), from the board, from My Work when nothing is up next, and from a story's Add tasks. A template is written as text, one task per line with its hours at the end, so pasting shares it. Adding shows the story, the sprint (running or next), ticks, and the hours against my time left. Titles the story already has start unticked.
- **Creating** (`useCreateItem`): one form in the shell, opened from the tab bar or a desktop page header. Type, title, hours, person and description are in view; sprint, priority, tags and links are under More options, which names the sprint. Create stays in view on phones. The new item opens on the screen you're on.
- **Phone header**: the page title is the phone `<h1>` (page headers are `hidden` below `md`, so each breakpoint has exactly one visible `<h1>`). The profile button shows initials, opens the menu sheet, and gets a red dot when the connection fails.
- **Bar at the top (md+)** (`AppTopbar`): every page in one row, the open one on white with its icon in colour, so the width goes to the work. Settings, Help and the theme are icons; the account button (`AccountMenu`) says what the app is connected to and gets a red dot when that fails. Below `lg` the pages show only their names.
- **Motion tokens** (`@theme`): `--ease-standard`, `--ease-emphasized`, `--duration-quick` (150ms), `--duration-moderate` (220ms). Use them as `duration-(--duration-moderate) ease-(--ease-standard)`.

### Back (`src/lib/back-stack.ts`)

**Back closes what opened last**, everywhere: a menu, a question, a sheet, then the item, then the page. The close button, Escape and a tap outside end in the same place and leave no extra step behind.

- The browser's history is the only source. The `ui` primitives add and remove the steps, so a screen needs no code. Use `useBackLayer` for a step inside a sheet, like a template's editor.
- **Never add a step without a touch.** Phone browsers skip those and leave the app. A sheet that refuses to close goes forward to its own step again.
- **Open on top, don't replace.** Standup opened from Today sits over it, so Back returns there with the typed hours.
- **Typed text that isn't saved asks first**, however it is closed (`unsaved` on `ActionSheet`, else `useDiscardGuard`). Drafts that are kept don't ask.
- To change the address from something that is closing, wrap it in `afterClosing`.

**Between pages, on phones** (`useGoTo`): there is never more than one tab on top of My Work.

- Back from Inbox, Search or Sprint goes to My Work, and Back from My Work leaves the app. Tapping My Work goes back to it instead of adding a step.
- Queries, Settings and Help go on top of the page they were opened from, and Back returns there.
- From `md` up every page is a step, as on a website.
- Links are handled for you. In code, use `useGoTo` instead of `router.push`.

### Sprint (`src/features/sprint`)

Two views in one tab, **Board** (first) and **Progress**, kept in the address (`?view=progress`). **Everyone** switches both between me and the whole team. **Sprint scope** (`MemberPicker`) ticks one person or several; nobody ticked is everyone. On phones it sits in the app bar with the team button, so the tabs (`ViewTabs`, for two or three views of one screen) take the whole width.

**Board**

- **Below `xl`: every title, with a track** (`BoardMap`, `MapRow`): a folder per User Story and a row per task. The title stands over a thin track with a slot per column, and the slot of its state is filled in the state's colour with the hours left, or "Done". It fills from the left with the Done colour as hours are logged. **Resolved never fills**: it waits for someone else, so it stays amber. The column names and counts stay on top while scrolling, exactly above the slots. In progress comes first, finished work last. A coral dot marks my own stuck work, and initials show when several people are on the board.
- **Tapping a row** opens `MapPanel` in the tab bar's place: the type's states (one tap moves it, with Undo), Log time with the slider, and Open. The board stays usable behind it: tap another row to switch, or the same one to close.
- **From `xl`: every column side by side** with full cards (`BoardLanes`), in the same folders. The heading also holds the hours finished and Add task.
- **Cards** (`xl`): title, hours bar, type, state, hours left, and the owner's initials when several people are shown. Finished cards show no hours bar. **Move** opens the usual "Move to" sheet with Undo. No dragging: it fights with scrolling on touch screens.
- **Columns are state categories**, so any process works. Cards are the same counted work as Progress. Big sprints draw 60 tasks, then "Show more".
- The board never waits for the burndown, or fails with it.

**Progress**: how the sprint is going, built with the `dataviz` method (form first, colour last, validated):

- **Each number shows once.** The answer first, then the reasons, then the work. Before adding a figure, check that no other card already has it.
- **The controls stay above everything they filter**: Board or Progress, the team and members button (only its icon on phones, where Refresh is in its sheet), and Everyone. The sprint's name and dates sit above it, with the team or the people when they need saying.
- **Hero** (`sprint-hero.tsx`), on blue: will I finish in time? "On track" or "8 h too much", then one bar and two numbers. The track is my time, white is the work left, and coral is what doesn't fit. A teammate, several people or the whole team get only the hours left, because their time isn't known.
- **Time left** (`sprintTimeLeft`) is the team's working days through the last day, less my and the team's days off in ADO, times the daily target, less what I logged today. **How your time is worked out** opens the sum.
- **Against the estimate** (`sprint-estimate.tsx`): completed as part of the likely total, with a mark at the original estimate. Not for Everyone: the team's hours come from Analytics and can differ from the items.
- **Tasks** (`sprint-tasks.tsx`): "3 of 7 done", a thin stacked bar in the state colours with its counts, and **See them on the Board**. No list here: the Board shows the same tasks with more, and one list is enough.
- **One counted set**: every number is computed over **leaf** sprint work (no child links, not Removed), with "done" from the process state categories (`summarizeSprintWork`, `isCountedSprintWork`). Never mix sources on one screen.
- **Burndown**: closed under a line that says how it's going ("6 h ahead of the ideal line"); open for Everyone. Emphasis form. Remaining is the `--action` 2px line with a 10% wash, the end dot (r4, 2px surface ring) and the one direct label; ideal is a grey 2px context line. Two series, so there's a line-key legend. Hairline solid gridlines on round ticks. A crosshair tooltip works with pointer and ←/→/Home/End, and **Show data** opens a table, so no value is hover-only. Rendered at measured pixel width (`useElementWidth`), not a scaled viewBox.

### States (`src/components/shared/states.tsx`)

- **Searchable pickers** (`SearchableSelect`, `SearchableMultiSelect`): both use `SearchableList`, a search box over a listbox. Focus stays in the box; arrows move, Enter picks. Always pass `label`: it's read out with the value ("Team: Shop Team").
- **EmptyState**: a big icon on a pale blue tile, a title that says what's missing, one line on why, and **one** action that helps (for example "Clear filters" or "New work item"). No border.
- **CrashScreen**: when a screen stops working. It says that saved work is safe, then Reload, the start page, and an email address. The navigation stays when only the screen failed (`error.tsx`), and `global-error.tsx` covers the rest. Every way out loads the page again.
- **ErrorState**: a card with a red icon and the message in ink, because red text was hard to read. Then ADO's suggestions when it returns any, and **Retry** (44px, shows progress).
- **RowsSkeleton**: placeholder rows shaped like tree rows, so a list doesn't jump when it loads. Use it for every list load; refetches keep the old render dimmed instead.

### Queries, Settings, setup, Help, offline

- **Queries**: phones show the library _or_ the open query; `lg` shows both. The library is a searchable folder tree of 52px rows. **Opening a query runs it**; results are Search's rows, each naming its User Story, with Show more, and WIQL sits in a disclosure.
- **One control for each job, on every screen**: `ViewTabs` for two or three views, `SearchField` for the search box on top of a page, a select as tall and with text as large as the fields beside it, and a 48px switch with a 44px hit area. A disclosure or section starts with one of our own icons in its job's colour, with no plate behind it.
- **Settings**: one card per topic: an icon, a bold title, a line on what it does, then the control. **Connection** is closed while it works and says what it's connected to; it opens by itself when it failed or has no project. Home screen shows only when the app can be installed. Theme is a one-row segmented radio group.
- **Quick add**: a + on every User Story heading (My Work, board) and "Add task" on the story's own screen open one small sheet: title, optional hours, Add. It stays open for the next task, keeps what was typed until it's saved, and says where the task goes ("Assigned to you, in Sprint 24"). **More fields** hands the text to the full form. Only items that hold tasks get a + (`takesTasks`).
- **App icon shortcuts** (`public/manifest.json`): Log time, New task, Sprint board, My Work, in that order because launchers may show only the first ones. `useLaunchAction` reads `?open=` once and cleans the link.
- **Brand**: the icon is an A crossed by a mint tick, on blue. `public/brand/icon.svg` is the only source: change it, then run `npm run brand:build` to remake every PNG, the favicon and the social image. In the app use `BrandMark` or `BrandLockup`, with no plate behind them.
- **Guides** (`/help/…`, `src/features/guides`): one question people search for per page, answered for everyone, not only for users of this app. Steps are numbered only when their order matters. Each fact comes from Microsoft's documentation, with the date it was last checked. When a guide changes, check it again and update that date.
- **First-run setup** (`ConnectionSetup`): two steps with one main button each, without the app's navigation: Connect (organization and token), then Choose your project. A refused token says so there and keeps the form. Continue keeps the project on screen. How long the token is remembered and the API version sit under More options.
- **Help**: public, so it works without the app shell. Sticky pill tabs, one card per section (`HelpSection`), numbered steps, and the app's own icon beside each screen; headings use `scroll-mt-24` so the tabs never cover them.
- **Offline**: one icon, one sentence, Try again.

## Redesign Roadmap

One PR per slice. Tick each when it merges to `main`. The first redesign (Boards+ / Ledger, six slices) shipped 2026-10-23.

- [x] 1. Groundwork: safe saves (#43) and local sign-in (#44)
- [x] 2. New look and shell: tokens, typeface, tab bar, menu, routes
- [x] 3. My Work: current-task cards, Up next grouped by User Story
- [x] 4. Task screen: story band, log time, comments on the task or its story
- [x] 5. Row quick actions
- [x] 6. Today timesheet
- [x] 7. Inbox and Search
- [x] 8. Sprint and remaining screens

Next phase, "fresh and board" (2026-12):

- [x] 1. 500-line limit and code structure (#55)
- [x] 2. Accent colours with one job each (#56)
- [x] 3. New brand from one SVG (#57)
- [x] 4. Sprint board (#58)
- [x] 5. Quick add (#59)
- [x] 6. App icon shortcuts (#60)
- [x] 7. README with generated screenshots (#61)

Next phase, "new look" (2026-12, #171-#182, see `.agents/features/new-look.md`):

- [x] 1. Foundation: Sea colours, story bookmarks, icons, the bar at the top
- [x] 2. My Work: the same card for every task
- [x] 3. Sprint board with titles on phones
- [x] 4. Task screen
- [x] 5. Inbox and Search
- [x] 6. Everything else, and the README pictures
- [x] 7. Fewer requests per save
- [x] 8. After trying it: Board slots that fill, several members in Sprint, icons for a team's own types and states

Ideas for what comes after are in `next-features-can-we-add/README.md`.
