# Pinned items and recents

Size: S · Impact: medium

## Problem

People go back to the same few items all sprint, such as a User Story they don't own, and search for them each time.

## Who it helps

Everyone.

## Rough scope

- Pin any item from its menu. Pins show at the top of Search.
- Recently opened items below them, kept on the device.

## ADO APIs

None new. Item IDs are kept in `localStorage` for each organization and project, and titles are loaded fresh.

## Open questions

- Should pinning also follow the item in ADO, so it reaches other devices? Following sends notifications, so probably not.
