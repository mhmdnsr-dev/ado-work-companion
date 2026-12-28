# Edit or delete my comment

Size: S · Impact: high

## Problem

A sent comment can only be taken back with Undo, while its message shows. After that, fixing a typo or a wrong name means opening dev.azure.com.

## Who it helps

Everyone who comments from a phone, where typing mistakes are common.

## Rough scope

- A menu on my own comments: Edit and Delete. Nothing on other people's.
- Edit opens the same comment box with the text in it. Delete asks first.
- An edited comment says so.

## ADO APIs

Delete is already used by Undo. Update is new for the app: `PATCH` on the comment, with its `format`.

## Open questions

- Comments written on the site can hold tables or pictures that our box can't show. Edit only what we can write back unchanged, and link to the site for the rest.
- What does Azure DevOps do with a mention that is added or removed by an edit?
