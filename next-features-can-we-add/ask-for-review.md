# Ask for a review

Size: S · Impact: medium

## Problem

Handing work over takes three steps today: change the state, write a comment, and mention the right person.

## Who it helps

Developers handing a task to a reviewer or tester.

## Rough scope

- One action on a task: pick the person, the new state and a short message.
- Remember the last person and state for each project.
- Show what will be saved and who gets notified first.

## ADO APIs

Existing `updateWorkItemFrom` and the comments API with mentions.

## Open questions

- If the comment fails after the state was saved, should the state go back?
