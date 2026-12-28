# Fields a state needs

Size: M · Impact: medium

## Problem

Some projects refuse a state until a field is filled in, such as a reason or a root cause. The app shows Azure DevOps' message, but not the field, so the person has to finish on the site.

## Who it helps

Teams with their own process rules.

## Rough scope

- When a state is refused because of a missing field, ask for that field in the same sheet and try again.
- Remember which fields a state needed, and ask for them first the next time.

## ADO APIs

`workitemtypes/{type}/fields` with allowed values. New for the app. It tells which fields are always required, but not which ones depend on the state, so the refusal itself has to be the source.

## Open questions

- Does the refusal name the field in a way we can rely on? Try it on a real project first.
