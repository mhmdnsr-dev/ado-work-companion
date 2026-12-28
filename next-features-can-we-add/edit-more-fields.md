# Edit more fields

Size: M · Impact: medium

## Problem

Acceptance criteria and repro steps can only be read, and a team's own fields don't show. Tags can be edited, but only by typing them exactly.

## Who it helps

People who write User Stories and bugs, and teams that sort by tags or by their own fields.

## Rough scope

- Suggest the project's tags while typing.
- Edit acceptance criteria and repro steps like the description.
- Later: the team's own fields, read first and then edited, one level down so daily work stays simple.

## ADO APIs

Existing `updateWorkItemFrom`. The list of tags and of a type's fields are new for the app.

## Open questions

- Long texts written on the site have formatting. Keep it when only a word changes, as the description does.
