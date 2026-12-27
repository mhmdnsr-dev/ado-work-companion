# what-changed

Branch: feat/what-changed · Started: 2026-12-27 · Status: shipped (2026-12-27, #117 → main via #116)

## Goal

After a day off, see in My Work what other people changed on my tasks, without opening each one.

## Decisions (with why)

- **Only my tasks.** Followed items already have the Inbox's Following list.
- **Text, not a number.** The Inbox counts what waits for an answer. This says what moved, so a mention can be in both without two counters.
- **Seen is a revision per item**, on the device (`ado.seenItems`, 500 items per project). A date would depend on clocks. Another device keeps its own.
- **The first visit starts with everything seen**, or every task would be news.
- **Only opening the task clears it** (or Mark as seen). Changing it elsewhere doesn't: hours are often logged from a tool that never shows the comments.
- **An item that is new to me** starts with "Assigned to you", and leaves out what happened before.
- **Links and board order don't count.** They change all the time and say nothing.
- **One request per changed task**, 4 at a time, at most 50 revisions. Past revisions never change, so an answer is kept and not asked for again.

## Open questions

- Tasks that left my list (closed or given away by someone else) aren't shown.

## Verification evidence (2026-12-27)

- `seen-items.test.ts` and `e2e/what-changed.spec.ts`.
- 360px in light, dark and 125% text, and 1280px: axe finds nothing, no sideways scroll.
- Not done: a real project, a real phone.
