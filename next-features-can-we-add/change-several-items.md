# Change several items at once

Size: M · Impact: medium

## Problem

Closing five finished tasks, or moving leftovers to the next sprint, means opening them one by one.

## Who it helps

Developers at the end of a sprint, and leads.

## Rough scope

- Press and hold a row to start selecting, then choose Move to, Sprint or Assign to.
- Show exactly what will change before saving.
- Save each item against its own version, report the ones that failed, and offer one Undo for all.

## ADO APIs

Existing `updateWorkItem` with its version check, one call per item.

## Open questions

- Press and hold must not clash with swipes or with text selection.
