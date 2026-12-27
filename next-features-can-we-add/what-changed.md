# What changed since you last looked

Size: M · Impact: high

## Problem

After a day off, finding what moved means opening task after task.

## Who it helps

Everyone with assigned tasks, most of all after days off.

## Rough scope

- A mark on tasks someone else changed since you last opened them.
- On the task, one line on what changed: state, hours, assignee, new comments. Your own changes don't count.
- “Seen” is kept on the device, like the opened items in Search.

## ADO APIs

The current list already has the revision and date. The details need one revisions request per changed item, a few at a time as in My week.

## Open questions

- Only my tasks, or followed ones too?
- How does it differ from the Inbox, so that nothing shows twice?
