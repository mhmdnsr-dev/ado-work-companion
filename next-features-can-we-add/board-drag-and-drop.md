# Drag and drop on the board

Size: M · Impact: medium

## Problem

Moving a task on Sprint › Board takes two taps: the task or its Move button, then the state. On a computer people expect to drag a card to another column, as on Azure DevOps.

## Who it helps

Anyone who uses the board with a mouse, and maybe on a phone.

## Rough scope

- **Computers first** (`xl`, where the columns are side by side): drag a card within its User Story's row to another column.
- Same save as **Move to**, with Undo. While it saves, the card shows it; if Azure DevOps refuses, it goes back and says why.
- Move stays, for the keyboard, screen readers and touch.
- Phones: only if press and hold works without getting in the way of scrolling. `DESIGN.md` says "No dragging" for that reason, so test it on a real phone before deciding.

## ADO APIs

None new. It uses the current state change, offline included.

## Open questions

- A column can hold several states, such as "Active" and "Ready for UAT". Ask on drop, or take the first one?
- Should dragging to another User Story change the parent? Probably not: too easy to do by accident.
- Should the order within a column be saved too?
