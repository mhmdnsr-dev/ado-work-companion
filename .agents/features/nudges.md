# nudges

Branch: feat/nudges · Started: 2026-12-26 · Status: in progress

## Goal

Point out stuck work on the card, with the action one tap away. The same branch fixes two things the user reported: clickable elements showed a normal mouse cursor, and empty sections on My Work disappeared without a word.

## Decisions (with why)

- **One nudge per card**, in order: Blocked tag, no hours left, nothing changed for 4 days. Four days, so a weekend alone never counts as stuck.
- **Started work only**, except for the Blocked tag. New work waits its turn, and resolved work waits for someone else.
- **Dismissed until the item changes** (by `rev`), on this device. Nothing is written to ADO.
- **Only my cards on the board.** Chasing other people's work belongs to the team board idea.
- **Blocked means the tag "Blocked"**, whole word, any case. Teams that use a state or field for it aren't covered yet.
- The cursor is one base rule in `globals.css`, because Tailwind 4 leaves buttons with the arrow.

## Open questions

- Overdue by due date: left out, since tasks here rarely have one.
- The searchable select's list has accessibility problems that were there before (found by axe with the list open): a missing name, and list items without the option role.

## Verification evidence (2026-12-26)

- New tests: nudge rules (unit), and nudges, empty sections and the cursor on six screens (e2e).
- Cursor scan of every visible clickable element at 1440px, including open menus, sheets, filters and the create form: no arrows left.
- axe on My Work and the board, phone and desktop, light and dark: 0 violations. No sideways scroll.
- `npm run verify` (162 unit tests) and `npm run test:e2e` (95 of 95).
- Opened on a real project, read-only: the empty messages show, and no task needed a nudge that day. Nudges have only been seen with mocked data.
